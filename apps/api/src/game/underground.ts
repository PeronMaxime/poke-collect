import { and, asc, eq, inArray, isNull, lte } from 'drizzle-orm';
import { pokemon, undergroundDigs } from '@poke/db';
import type { Db } from '@poke/db';
import {
  addStacks,
  canDig,
  digBonuses,
  digRoute,
  isValidDigRoute,
  isValidDigDuration,
  isTabUnlocked,
  noDigBonuses,
  openTierIds,
  resolveDig,
  undergroundNeedsProgress,
} from '@poke/game-core';
import type { DigBonuses, GameContext, PlayerProgress } from '@poke/game-core';
import type {
  ClaimDigsResponse,
  RecallDigResponse,
  StartDigInput,
  UndergroundDigDto,
} from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { newSeed, requireStartedProfile } from './expeditions';
import { addItems, assertAvailable, playerProgress } from './store';
import { playerTransaction } from './tx';

/**
 * Souterrains : le joueur envoie des Pokémon Sol creuser dans la galerie (une seule, donc une
 * fouille au plus à la fois) pour une durée choisie.
 * Le départ fige la graine, la durée, les paliers ouverts, les bonus des talents et la version de
 * contenu ; les Pokémon restent occupés jusqu'à la réclamation, où le butin se calcule
 * (`resolveDig`). Rappelés avant la fin, ils rentrent sans rien, sauf si un talent de l'équipe
 * garde la fouille (Roc Solide) : elle rapporte alors ce qu'elle a trouvé jusque-là.
 */

/** Une fouille telle qu'elle est enregistrée. */
export type UndergroundDigRow = typeof undergroundDigs.$inferSelect;

/** Bonus figés d'une fouille ; aucun pour une fouille partie avant les talents de fouille. */
const bonusesOf = (row: UndergroundDigRow): DigBonuses =>
  row.bonuses ?? noDigBonuses(row.team.length);

/** Ce que `resolveDig` lit d'une fouille, sur `minutes` minutes de creusage. */
const planOf = (row: UndergroundDigRow, minutes: number) => ({
  seed: row.seed,
  minutes,
  bonuses: bonusesOf(row),
  tierIds: row.tierIds,
  route: row.route,
});

/** La fouille telle que le jeu la reçoit. */
export function toUndergroundDigDto(row: UndergroundDigRow): UndergroundDigDto {
  return {
    id: row.id,
    pokemonIds: row.team,
    minutes: row.minutes,
    tierIds: row.tierIds,
    route: row.route,
    bonuses: bonusesOf(row),
    startedAt: row.startedAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
  };
}

/** La fouille pas encore réclamée (en cours ou terminée), s'il y en a une. */
export async function activeDig(db: Db, userId: string): Promise<UndergroundDigRow | null> {
  const [row] = await db
    .select()
    .from(undergroundDigs)
    .where(and(eq(undergroundDigs.ownerId, userId), isNull(undergroundDigs.claimedAt)));
  return row ?? null;
}

/** Avancement vide : suffit quand aucun palier n'a de condition. */
const NO_PROGRESS: PlayerProgress = {
  caughtSpeciesIds: new Set(),
  defeatedTrainerIds: new Set(),
  eggsHatched: 0,
};

/**
 * Zones et butins supplémentaires ouverts au joueur aujourd'hui. L'avancement n'est lu que si l'un
 * d'eux a une condition.
 */
export async function openUndergroundTiers(
  db: Db,
  ctx: GameContext,
  userId: string,
): Promise<string[]> {
  const progress = undergroundNeedsProgress(ctx)
    ? await playerProgress(db, ctx, userId)
    : NO_PROGRESS;
  return openTierIds(ctx, progress);
}

/**
 * Envoie des Pokémon creuser dans la galerie, si l'onglet est ouvert et la galerie libre : tous du type exigé, possédés et
 * disponibles (ni occupés, ni K.O., ni en soins), sans dépasser le nombre réglé, pour une durée
 * entre les bornes réglées (la plus courte avancée au premier coup de pioche du plus rapide), sur un parcours d'une zone par palier (zones ouvertes au joueur, ou
 * par défaut), enregistré complet. Les bonus de leurs talents sont figés avec la fouille.
 */
export async function startDig(
  db: Db,
  content: ContentCache,
  userId: string,
  input: StartDigInput,
  now: Date,
): Promise<UndergroundDigRow> {
  const ctx = await content.get();
  // Avancement lu une fois : il sert à l'onglet et aux paliers ouverts.
  const progress = await playerProgress(db, ctx, userId);
  if (!isTabUnlocked(ctx, 'underground', progress)) {
    throw new GameError(403, 'TAB_LOCKED', { tab: 'underground' });
  }
  const settings = ctx.balance.underground;
  const ids = input.pokemonIds;
  if (new Set(ids).size !== ids.length || ids.length > settings.maxTeamSize) {
    throw new GameError(400, 'DIG_TEAM_SIZE', { max: settings.maxTeamSize });
  }
  await requireStartedProfile(db, userId);
  const tierIds = openTierIds(ctx, progress);
  if (!isValidDigRoute(ctx, input.route ?? [], tierIds)) {
    throw new GameError(400, 'INVALID_DIG_ROUTE');
  }
  const route = digRoute(settings, input.route).map((t) => t.id);

  return playerTransaction(db, userId, async (tx) => {
    if (await activeDig(tx, userId)) throw new GameError(409, 'GALLERY_BUSY');
    const rows = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.ownerId, userId), inArray(pokemon.id, ids)));
    if (rows.length !== ids.length) throw new GameError(404, 'POKEMON_NOT_FOUND');
    if (rows.some((r) => !canDig(ctx, r))) {
      throw new GameError(400, 'NOT_A_DIGGER', { type: settings.requiredType });
    }
    await assertAvailable(tx, userId, rows, now);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const bonuses = digBonuses(
      ctx,
      ids.map((id) => byId.get(id)!),
    );
    // La durée la plus courte dépend de la cadence de l'équipe (Piège Sable l'avance).
    if (!isValidDigDuration(ctx, input.minutes, bonuses.rates)) {
      throw new GameError(400, 'INVALID_DURATION');
    }
    const [row] = await tx
      .insert(undergroundDigs)
      .values({
        ownerId: userId,
        team: ids,
        minutes: input.minutes,
        tierIds,
        route,
        contentVersionId: ctx.content.versionId,
        seed: newSeed(),
        bonuses,
        startedAt: now,
        endsAt: new Date(now.getTime() + input.minutes * 60_000),
      })
      .returning();
    return row!;
  });
}

/**
 * Rappelle les Pokémon d'une fouille pas encore terminée. Sans bonus qui la garde, ils rentrent sans
 * rien (la fouille est effacée) ; avec (Roc Solide), elle se résout sur les minutes entières déjà
 * écoulées, son butin est enregistré avec elle et versé au sac. Une fouille terminée ne se rappelle
 * plus, elle se réclame (`ALREADY_FINISHED`).
 */
export async function recallDig(
  db: Db,
  content: ContentCache,
  userId: string,
  digId: string,
  now: Date,
): Promise<RecallDigResponse> {
  // Contenu de la fouille chargé avant la transaction (même raison que `claimDigs`).
  const [pending] = await db
    .select({ versionId: undergroundDigs.contentVersionId })
    .from(undergroundDigs)
    .where(and(eq(undergroundDigs.ownerId, userId), eq(undergroundDigs.id, digId)));
  const ctx = pending ? await content.version(pending.versionId) : null;

  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(undergroundDigs)
      .where(
        and(
          eq(undergroundDigs.ownerId, userId),
          eq(undergroundDigs.id, digId),
          isNull(undergroundDigs.claimedAt),
        ),
      );
    if (!row) throw new GameError(404, 'DIG_NOT_FOUND');
    if (row.endsAt <= now) throw new GameError(409, 'ALREADY_FINISHED');
    if (ctx && bonusesOf(row).keepOnRecall) {
      const elapsed = Math.floor((now.getTime() - row.startedAt.getTime()) / 60_000);
      const loot = resolveDig(ctx, planOf(row, Math.max(0, elapsed)));
      const [kept] = await tx
        .update(undergroundDigs)
        .set({ claimedAt: now, loot })
        .where(eq(undergroundDigs.id, row.id))
        .returning();
      await addItems(tx, userId, loot);
      return { dig: toUndergroundDigDto(kept!), loot };
    }
    await tx.delete(undergroundDigs).where(eq(undergroundDigs.id, row.id));
    return { dig: toUndergroundDigDto(row), loot: [] };
  });
}

/**
 * Réclame toutes les fouilles terminées : chacune se résout avec le contenu de son départ, son
 * butin est enregistré avec elle et versé au sac, et ses Pokémon redeviennent disponibles.
 */
export async function claimDigs(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<ClaimDigsResponse> {
  // Contenu chargé avant la transaction : le cache lit via `db`, ce qui bloquerait PGlite
  // (connexion unique) si la lecture attendait la fin de la transaction en cours.
  const [versions] = await Promise.all([
    db
      .selectDistinct({ versionId: undergroundDigs.contentVersionId })
      .from(undergroundDigs)
      .where(and(eq(undergroundDigs.ownerId, userId), isNull(undergroundDigs.claimedAt))),
    requireStartedProfile(db, userId),
  ]);
  await Promise.all(versions.map((v) => content.version(v.versionId)));

  return playerTransaction(db, userId, async (tx) => {
    const ready = await tx
      .select()
      .from(undergroundDigs)
      .where(
        and(
          eq(undergroundDigs.ownerId, userId),
          isNull(undergroundDigs.claimedAt),
          lte(undergroundDigs.endsAt, now),
        ),
      )
      .orderBy(asc(undergroundDigs.endsAt), asc(undergroundDigs.id));
    if (ready.length === 0) throw new GameError(409, 'NO_DIG_READY');

    const total = new Map<string, number>();
    for (const dig of ready) {
      const ctx = await content.version(dig.contentVersionId);
      const loot = resolveDig(ctx, planOf(dig, dig.minutes));
      await tx
        .update(undergroundDigs)
        .set({ claimedAt: now, loot })
        .where(eq(undergroundDigs.id, dig.id));
      addStacks(total, loot);
    }
    const loot = [...total].map(([itemId, quantity]) => ({ itemId, quantity }));
    await addItems(tx, userId, loot);
    return { digs: ready.length, loot };
  });
}
