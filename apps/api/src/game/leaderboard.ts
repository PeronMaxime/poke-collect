import { and, asc, isNotNull, sql } from 'drizzle-orm';
import type { SQL } from 'drizzle-orm';
import { playerProfiles, pokedex, trainerProgress } from '@poke/db';
import type { Db } from '@poke/db';
import type { GameContext } from '@poke/game-core';
import type { LeaderboardEntryDto, LeaderboardKind, LeaderboardResponse } from '@poke/shared';
import { displayedFavorite, favoriteColumns } from './favorite';

/**
 * Classements des dresseurs, calculés en SQL à chaque lecture (les 50 premiers et le rang du
 * joueur).
 */

/** Nombre de dresseurs affichés en tête de classement. */
const LEADERBOARD_SIZE = 50;

/**
 * Espèces capturées (ou en shiny), sous-requête corrélée au profil. Aucune forme alternative ne
 * compte (régionale, Méga, Gigamax…) : une espèce, une case.
 */
function caughtCount(shiny: boolean): SQL {
  return sql`(select count(*) from ${pokedex}
      where ${pokedex.ownerId} = ${playerProfiles.userId}
        and ${shiny ? pokedex.caughtShiny : pokedex.caught})`;
}

/** Valeur classée de chaque joueur (sous-requête corrélée au profil). */
function rankedValue(ctx: GameContext, kind: LeaderboardKind): SQL {
  switch (kind) {
    case 'species':
      return caughtCount(false);
    case 'shiny':
      return caughtCount(true);
    case 'money':
      return sql`${playerProfiles.currency}`;
    case 'championRenown':
      return sql`${playerProfiles.championRenown}`;
    case 'trainerRenown':
      return sql`${playerProfiles.trainerRenown}`;
    case 'badges': {
      // Un badge = un dresseur à badge battu au moins une fois (comme `earnedBadges`).
      const ids = ctx.trainers.filter((t) => t.badge).map((t) => t.id);
      if (ids.length === 0) return sql`0`;
      return sql`(select count(*) from ${trainerProgress}
        where ${trainerProgress.ownerId} = ${playerProfiles.userId}
          and ${trainerProgress.wins} > 0
          and ${trainerProgress.trainerId} in (${sql.join(
            ids.map((id) => sql`${id}`),
            sql`, `,
          )}))`;
    }
  }
}

/** Renommées : seuls les joueurs qui ont déjà combattu en arène (renommée enregistrée). */
function rankedOnly(kind: LeaderboardKind): SQL | undefined {
  if (kind === 'championRenown') return isNotNull(playerProfiles.championRenown);
  if (kind === 'trainerRenown') return isNotNull(playerProfiles.trainerRenown);
  return undefined;
}

/** Classement des dresseurs ayant commencé l'aventure (starter choisi). */
export async function leaderboard(
  db: Db,
  ctx: GameContext,
  userId: string,
  kind: LeaderboardKind,
): Promise<LeaderboardResponse> {
  const value = rankedValue(ctx, kind);
  const ranked = db.$with('ranked').as(
    db
      .select({
        userId: playerProfiles.userId,
        trainerName: playerProfiles.trainerName,
        ...favoriteColumns,
        value: sql<number>`${value}`.mapWith(Number).as('value'),
        rank: sql<number>`rank() over (order by ${value} desc)`.mapWith(Number).as('rank'),
      })
      .from(playerProfiles)
      .where(and(isNotNull(playerProfiles.starterSpeciesId), rankedOnly(kind))),
  );
  const rows = await db
    .with(ranked)
    .select()
    .from(ranked)
    .orderBy(asc(ranked.rank), asc(sql`lower(${ranked.trainerName})`));

  const toEntry = (row: (typeof rows)[number]): LeaderboardEntryDto => ({
    rank: row.rank,
    trainerName: row.trainerName,
    favorite: displayedFavorite(row),
    value: row.value,
    isMe: row.userId === userId,
  });
  const mine = rows.find((r) => r.userId === userId);
  return {
    kind,
    entries: rows.slice(0, LEADERBOARD_SIZE).map(toEntry),
    me: mine ? toEntry(mine) : null,
    total: rows.length,
  };
}
