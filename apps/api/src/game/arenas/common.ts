import { and, count, eq, gt, isNotNull } from 'drizzle-orm';
import { arenaBattles, arenas, playerProfiles } from '@poke/db';
import type { Db } from '@poke/db';
import type { GameContext } from '@poke/game-core';
import type { ArenaRatingsDto, MyArenaDto } from '@poke/shared';

/**
 * Arènes des joueurs : lectures communes (renommées, son arène).
 */

/** L'arène d'un joueur telle qu'elle est enregistrée. */
export type ArenaRow = typeof arenas.$inferSelect;

/** Renommées et Points Combat d'un joueur (renommée absente = renommée de départ). */
export async function arenaRatings(
  db: Db,
  ctx: GameContext,
  userId: string,
): Promise<ArenaRatingsDto> {
  const [row] = await db
    .select({
      trainerRenown: playerProfiles.trainerRenown,
      championRenown: playerProfiles.championRenown,
      battlePoints: playerProfiles.battlePoints,
    })
    .from(playerProfiles)
    .where(eq(playerProfiles.userId, userId));
  const start = ctx.balance.arenas.startingRenown;
  return {
    trainerRenown: row?.trainerRenown ?? start,
    championRenown: row?.championRenown ?? start,
    battlePoints: row?.battlePoints ?? 0,
  };
}

/** L'arène du joueur ; undefined s'il n'en a jamais enregistré. */
export async function findOwnArena(db: Db, userId: string): Promise<ArenaRow | undefined> {
  const [row] = await db.select().from(arenas).where(eq(arenas.ownerId, userId));
  return row;
}

/** Son arène telle que le jeu la reçoit, avec le nombre de défenses pas encore lues. */
export async function toMyArenaDto(db: Db, row: ArenaRow): Promise<MyArenaDto> {
  const [unseen] = await db
    .select({ n: count() })
    .from(arenaBattles)
    .where(
      and(
        eq(arenaBattles.arenaId, row.id),
        row.journalSeenAt ? gt(arenaBattles.claimedAt, row.journalSeenAt) : undefined,
        // Un combat pas encore réclamé n'est pas encore une défense.
        isNotNull(arenaBattles.claimedAt),
      ),
    );
  return {
    id: row.id,
    team: row.team,
    open: row.open,
    wins: row.wins,
    losses: row.losses,
    unseenDefenses: unseen?.n ?? 0,
  };
}
