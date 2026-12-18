import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { arenaBattles, arenas, playerProfiles, pokemon } from '@poke/db';
import type { Db } from '@poke/db';
import {
  applyRenown,
  arenaStakes,
  playerBonuses,
  reachedBattleForms,
  resolveArenaBattle,
} from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { StoredArenaBattleResult } from '@poke/shared';
import type { ContentCache } from '../../content-cache';
import { GameError } from '../errors';
import { playerTransaction } from '../tx';
import { recordGuildActivity } from '../guilds';
import { metEnemies } from '../dungeons';
import { claimedRewards, recordPokedex, toInstance } from '../store';
import { activeArenaBattle, arenaBattleState, findArenaBattle } from './battle';
import type { ArenaBattleRow } from './battle';

/**
 * Réclamation d'un combat d'arène : XP et K.O. du challenger, puis les renommées (celle de
 * dresseur du challenger, celle de champion du propriétaire de l'arène) et les Points Combat.
 */

/** Renommée enregistrée d'un joueur, verrouillée jusqu'à la fin de la transaction. */
async function lockedRenown(
  db: Db,
  userId: string,
  column: typeof playerProfiles.trainerRenown | typeof playerProfiles.championRenown,
): Promise<number | null> {
  const [row] = await db
    .select({ renown: column })
    .from(playerProfiles)
    .where(eq(playerProfiles.userId, userId))
    .for('update');
  return row?.renown ?? null;
}

/**
 * Règle les renommées d'un combat terminé : le vainqueur gagne ce que le vaincu perd (jamais sous
 * 0), le challenger vainqueur gagne aussi ses Points Combat ; le bilan de l'arène suit. La fuite
 * et le temps écoulé comptent comme une défaite du challenger.
 */
async function settleRenown(
  db: Db,
  ctx: GameContext,
  userId: string,
  arenaId: string,
  win: boolean,
) {
  const settings = ctx.balance.arenas;
  const [arena] = await db.select().from(arenas).where(eq(arenas.id, arenaId));
  const start = settings.startingRenown;
  // Le challenger d'abord (son propre verrou est déjà pris), puis le champion.
  const mine = (await lockedRenown(db, userId, playerProfiles.trainerRenown)) ?? start;
  const theirs = arena
    ? ((await lockedRenown(db, arena.ownerId, playerProfiles.championRenown)) ?? start)
    : start;
  const stakes = arenaStakes(settings, mine, theirs);
  const renownDelta = win ? stakes.win.renown : -stakes.loss.renown;
  const battlePoints = win ? stakes.win.battlePoints : 0;
  const renownAfter = applyRenown(mine, renownDelta);
  const championAfter = applyRenown(theirs, -renownDelta);
  await db
    .update(playerProfiles)
    .set({
      trainerRenown: renownAfter,
      battlePoints: sql`${playerProfiles.battlePoints} + ${battlePoints}`,
    })
    .where(eq(playerProfiles.userId, userId));
  if (arena) {
    await db
      .update(playerProfiles)
      .set({ championRenown: championAfter })
      .where(eq(playerProfiles.userId, arena.ownerId));
    await db
      .update(arenas)
      .set(win ? { losses: sql`${arenas.losses} + 1` } : { wins: sql`${arenas.wins} + 1` })
      .where(eq(arenas.id, arena.id));
  }
  return {
    renownDelta: renownAfter - mine,
    renownAfter,
    championRenownDelta: championAfter - theirs,
    battlePoints,
  };
}

/** Réclame un combat d'arène terminé ; renvoie la ligne réglée. */
export async function claimArenaBattle(
  db: Db,
  content: ContentCache,
  userId: string,
  battleId: string,
  now: Date,
): Promise<ArenaBattleRow> {
  const found = await findArenaBattle(db, userId, battleId);
  if (arenaBattleState(found, now).outcome === null) {
    throw new GameError(409, 'NOT_FINISHED', { endsAt: found.endsAt });
  }
  const ctx = await content.version(found.contentVersionId);
  // Renommées et quêtes de guilde suivent le contenu publié.
  const published = await content.get();

  return playerTransaction(db, userId, async (tx) => {
    const [locked] = await tx
      .update(arenaBattles)
      .set({ claimedAt: now })
      .where(and(eq(arenaBattles.id, found.id), isNull(arenaBattles.claimedAt)))
      .returning();
    if (!locked) throw new GameError(409, 'ALREADY_CLAIMED');

    const teamRows = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.ownerId, userId), inArray(pokemon.id, found.team)));
    const byId = new Map(teamRows.map((r) => [r.id, toInstance(r)]));
    const team = found.team.flatMap((id) => byId.get(id) ?? []);
    const result = resolveArenaBattle(ctx, {
      setup: found.setup,
      commands: found.commands,
      fledAtMs: found.fledAtMs,
      team,
      bonuses: playerBonuses(ctx, await claimedRewards(tx, userId)),
    });
    const win = result.outcome === 'win';

    const knockedOut = new Set(result.knockedOut);
    for (const m of result.team) {
      await tx
        .update(pokemon)
        .set({
          xp: m.xpAfter,
          level: m.levelAfter,
          happiness: m.happinessAfter,
          ...(knockedOut.has(m.id) && { knockedOut: true }),
        })
        .where(eq(pokemon.id, m.id));
    }
    await recordPokedex(tx, userId, {
      met: metEnemies(found.setup, result.defeated),
      // Formes de combat prises par l'équipe : capturées (collections).
      caught: reachedBattleForms(found.setup, found.commands, found.fledAtMs),
      at: now,
    });
    await recordGuildActivity(tx, published, userId, { battlesWon: win ? 1 : 0 }, now);
    const renown = await settleRenown(tx, published, userId, found.arenaId, win);

    const stored: StoredArenaBattleResult = { ...result, ...renown };
    const [claimed] = await tx
      .update(arenaBattles)
      .set({ outcome: result.outcome, result: stored })
      .where(eq(arenaBattles.id, found.id))
      .returning();
    return claimed!;
  });
}

/**
 * Réclame le combat d'arène du joueur s'il est terminé (il a quitté la page pendant le combat).
 * Renvoie vrai si un combat est encore en cours.
 */
export async function settleFinishedArenaBattle(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<boolean> {
  const battle = await activeArenaBattle(db, userId);
  if (!battle) return false;
  if (arenaBattleState(battle, now).outcome === null) return true;
  await claimArenaBattle(db, content, userId, battle.id, now).catch((err: unknown) => {
    if (!(err instanceof GameError && err.code === 'ALREADY_CLAIMED')) throw err;
  });
  return false;
}
