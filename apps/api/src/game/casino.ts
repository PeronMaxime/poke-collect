import { and, eq, sql } from 'drizzle-orm';
import { playerProfiles } from '@poke/db';
import type { Db } from '@poke/db';
import type { GameContext, PlayerProgress } from '@poke/game-core';
import {
  casinoPokemon,
  coinsPrice,
  isPrizeUnlocked,
  isTabUnlocked,
  spinSlots,
} from '@poke/game-core';
import type {
  BuyCoinsResponse,
  CasinoResponse,
  ClaimPrizeResponse,
  SpinResponse,
} from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { newSeed, requireStartedProfile } from './expeditions';
import {
  addItems,
  insertPokemon,
  playerProgress,
  recordPokedex,
  shinyBoost,
  toPokemonDto,
} from './store';
import { playerTransaction } from './tx';

/**
 * Casino : jetons du joueur (`player_profiles.casino_coins`), jetons de bienvenue (une fois), achat de jetons, parties de machine à sous et échange de lots. Le serveur tire chaque
 * partie avec une graine neuve ; le jeu ne fait qu'afficher le résultat. Chaque action exige
 * l'onglet débloqué (`TAB_LOCKED`).
 */

/**
 * Débite `amount` jetons (et crédite `won`, en une seule écriture) si le joueur les a, sinon
 * refuse (`NOT_ENOUGH_COINS`). Renvoie le solde.
 */
async function takeCoins(db: Db, userId: string, amount: number, won = 0): Promise<number> {
  const [row] = await db
    .update(playerProfiles)
    .set({ casinoCoins: sql`${playerProfiles.casinoCoins} + ${won - amount}` })
    .where(and(eq(playerProfiles.userId, userId), sql`${playerProfiles.casinoCoins} >= ${amount}`))
    .returning({ coins: playerProfiles.casinoCoins });
  if (!row) throw new GameError(409, 'NOT_ENOUGH_COINS');
  return row.coins;
}

/**
 * Avancement du joueur, casino débloqué (sinon `TAB_LOCKED`) ; lu une fois par requête, il sert
 * aussi aux conditions des lots.
 */
async function casinoProgress(db: Db, ctx: GameContext, userId: string): Promise<PlayerProgress> {
  const progress = await playerProgress(db, ctx, userId);
  if (!isTabUnlocked(ctx, 'casino', progress)) {
    throw new GameError(403, 'TAB_LOCKED', { tab: 'casino' });
  }
  return progress;
}

/** Lots proposés au joueur : ceux dont la condition est remplie, dans l'ordre du contenu. */
const offeredPrizeIds = (ctx: GameContext, progress: PlayerProgress): string[] =>
  ctx.balance.casino.prizes.filter((p) => isPrizeUnlocked(ctx, p, progress)).map((p) => p.id);

/**
 * Jetons et argent du joueur, jetons de bienvenue encore à récupérer (ceux du contenu tant que
 * le joueur ne les a pas pris, 0 ensuite) et lots proposés (condition de chacun remplie).
 */
export async function casinoState(
  db: Db,
  content: ContentCache,
  userId: string,
): Promise<CasinoResponse> {
  const ctx = await content.get();
  const progress = await casinoProgress(db, ctx, userId);
  const profile = await requireStartedProfile(db, userId);
  return {
    coins: profile.casinoCoins,
    currency: profile.currency,
    welcomeCoins: profile.casinoOpenedAt ? 0 : ctx.balance.casino.welcomeCoins,
    prizeIds: offeredPrizeIds(ctx, progress),
  };
}

/**
 * Donne les jetons de bienvenue, une seule fois : la date
 * d'ouverture fait office de verrou ; refusé ensuite (`ALREADY_CLAIMED`).
 */
export async function claimWelcomeCoins(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<CasinoResponse> {
  const ctx = await content.get();
  const progress = await casinoProgress(db, ctx, userId);
  await requireStartedProfile(db, userId);
  const welcome = ctx.balance.casino.welcomeCoins;
  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .update(playerProfiles)
      .set({
        casinoOpenedAt: now,
        casinoCoins: sql`${playerProfiles.casinoCoins} + ${welcome}`,
      })
      .where(and(eq(playerProfiles.userId, userId), sql`${playerProfiles.casinoOpenedAt} is null`))
      .returning({ coins: playerProfiles.casinoCoins, currency: playerProfiles.currency });
    if (!row) throw new GameError(409, 'ALREADY_CLAIMED');
    return { ...row, welcomeCoins: 0, prizeIds: offeredPrizeIds(ctx, progress) };
  });
}

/** Achète `quantity` jetons au prix du contenu ; refusé sans assez d'argent (`NOT_ENOUGH_MONEY`). */
export async function buyCoins(
  db: Db,
  content: ContentCache,
  userId: string,
  quantity: number,
): Promise<BuyCoinsResponse> {
  const ctx = await content.get();
  await casinoProgress(db, ctx, userId);
  await requireStartedProfile(db, userId);
  const totalPrice = coinsPrice(ctx.balance.casino, quantity);
  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .update(playerProfiles)
      .set({
        currency: sql`${playerProfiles.currency} - ${totalPrice}`,
        casinoCoins: sql`${playerProfiles.casinoCoins} + ${quantity}`,
      })
      .where(
        and(eq(playerProfiles.userId, userId), sql`${playerProfiles.currency} >= ${totalPrice}`),
      )
      .returning({ coins: playerProfiles.casinoCoins, currency: playerProfiles.currency });
    if (!row) throw new GameError(409, 'NOT_ENOUGH_MONEY');
    return { quantity, totalPrice, ...row };
  });
}

/**
 * Une partie de machine à sous : la mise (l'une de celles du contenu, sinon `INVALID_BET`) est
 * débitée, la grille tirée avec une graine neuve, et le gain crédité dans la même transaction.
 */
export async function spin(
  db: Db,
  content: ContentCache,
  userId: string,
  bet: number,
): Promise<SpinResponse> {
  const ctx = await content.get();
  await casinoProgress(db, ctx, userId);
  await requireStartedProfile(db, userId);
  const settings = ctx.balance.casino;
  if (!settings.bets.includes(bet)) throw new GameError(400, 'INVALID_BET');
  const result = spinSlots(settings, newSeed(), bet);
  return playerTransaction(db, userId, async (tx) => ({
    bet,
    ...result,
    coins: await takeCoins(tx, userId, bet, result.won),
  }));
}

/**
 * Échange un lot contre ses jetons : des objets au sac, ou un Pokémon tiré comme un sauvage
 * (Charme Chroma compris), au PC et au Pokédex. Sans limite d'échange ; un lot dont la condition
 * n'est pas remplie est refusé (`PRIZE_LOCKED`).
 */
export async function claimPrize(
  db: Db,
  content: ContentCache,
  userId: string,
  prizeId: string,
  now: Date,
): Promise<ClaimPrizeResponse> {
  const ctx = await content.get();
  const progress = await casinoProgress(db, ctx, userId);
  await requireStartedProfile(db, userId);
  const prize = ctx.balance.casino.prizes.find((p) => p.id === prizeId);
  if (!prize) throw new GameError(404, 'PRIZE_NOT_FOUND');
  if (!isPrizeUnlocked(ctx, prize, progress)) {
    throw new GameError(403, 'PRIZE_LOCKED');
  }
  const { reward } = prize;
  return playerTransaction(db, userId, async (tx) => {
    const coins = await takeCoins(tx, userId, prize.coins);
    const empty = { newSpeciesIds: [], newFormIds: [] };
    if (reward.type === 'item') {
      const item = { itemId: reward.itemId, quantity: reward.quantity };
      await addItems(tx, userId, [item]);
      return { prizeId, coins, item, pokemon: null, ...empty };
    }
    const child = casinoPokemon(ctx, reward, newSeed(), await shinyBoost(tx, ctx, userId));
    const region = ctx.regions.find((r) => r.speciesIds.includes(child.speciesId));
    const [row] = await insertPokemon(tx, userId, [child], {
      origin: 'casino',
      originRegion: region?.id ?? null,
      at: now,
    });
    const newInDex = await recordPokedex(tx, userId, {
      seen: [row!.speciesId],
      caught: [row!],
      at: now,
    });
    return { prizeId, coins, item: null, pokemon: toPokemonDto(row!), ...newInDex };
  });
}
