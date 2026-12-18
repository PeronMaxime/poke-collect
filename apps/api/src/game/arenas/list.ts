import { and, desc, eq, isNotNull, max, ne, sql } from 'drizzle-orm';
import { arenaBattles, arenas, playerProfiles } from '@poke/db';
import type { Db } from '@poke/db';
import { arenaChallengeStatus, arenaStakes } from '@poke/game-core';
import type { DungeonFighter } from '@poke/game-core';
import type {
  ArenaDefenseDto,
  ArenaDefenseFighterDto,
  ArenaListEntryDto,
  ArenaListResponse,
  StoredArenaBattleResult,
} from '@poke/shared';
import type { ContentCache } from '../../content-cache';
import { requireStartedProfile } from '../expeditions';
import { displayedFavorite, favoriteColumns } from '../favorite';
import { arenaRatings, findOwnArena } from './common';

/**
 * Arènes des joueurs : la liste des arènes à défier (sans leur équipe) et le journal des défenses
 * de son arène.
 */

/** Arènes proposées au plus, les plus renommées d'abord. */
const LIST_SIZE = 100;

/** Défenses gardées dans le journal. */
const JOURNAL_SIZE = 30;

/**
 * Arènes ouvertes des autres joueurs (pas la sienne ; celles de ses profils secondaires, oui :
 * pratique pour essayer, et ces profils disparaîtront après la bêta), les plus renommées d'abord, avec ce que la victoire ou la défaite rapporterait et le délai avant de pouvoir
 * redéfier celles affrontées récemment. Leur équipe reste secrète.
 */
export async function arenaList(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<ArenaListResponse> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const settings = ctx.balance.arenas;
  const ratings = await arenaRatings(db, ctx, userId);
  const renown = sql<number>`coalesce(${playerProfiles.championRenown}, ${settings.startingRenown})`;
  const rows = await db
    .select({
      id: arenas.id,
      championName: playerProfiles.trainerName,
      ...favoriteColumns,
      championRenown: renown.mapWith(Number),
      wins: arenas.wins,
      losses: arenas.losses,
    })
    .from(arenas)
    .innerJoin(playerProfiles, eq(playerProfiles.userId, arenas.ownerId))
    .where(
      and(
        eq(arenas.open, true),
        sql`jsonb_array_length(${arenas.team}) > 0`,
        ne(arenas.ownerId, userId),
      ),
    )
    .orderBy(desc(renown), playerProfiles.trainerName)
    .limit(LIST_SIZE);
  const recent = await db
    .select({ arenaId: arenaBattles.arenaId, at: max(arenaBattles.startedAt) })
    .from(arenaBattles)
    .where(eq(arenaBattles.ownerId, userId))
    .groupBy(arenaBattles.arenaId);
  const lastAgainst = new Map(recent.map((r) => [r.arenaId, r.at]));

  const entries: ArenaListEntryDto[] = rows.map((row) => {
    const status = arenaChallengeStatus(settings, null, lastAgainst.get(row.id) ?? null, now);
    return {
      id: row.id,
      championName: row.championName,
      favorite: displayedFavorite(row),
      championRenown: row.championRenown,
      wins: row.wins,
      losses: row.losses,
      restedUntil: status.state === 'rested' ? status.until.toISOString() : null,
      stakes: arenaStakes(settings, ratings.trainerRenown, row.championRenown),
    };
  });
  return { serverTime: now.toISOString(), arenas: entries };
}

/** Un combattant du journal : ce qu'en montre la ligne dépliée. */
function defenseFighter(f: DungeonFighter, knockedOut: boolean): ArenaDefenseFighterDto {
  return {
    speciesId: f.speciesId,
    formId: f.formId,
    level: f.level,
    isShiny: f.isShiny,
    knockedOut,
  };
}

/** Derniers combats livrés dans son arène, du plus récent au plus ancien. */
export async function arenaJournal(db: Db, userId: string): Promise<ArenaDefenseDto[]> {
  const arena = await findOwnArena(db, userId);
  if (!arena) return [];
  const rows = await db
    .select({
      id: arenaBattles.id,
      challengerName: playerProfiles.trainerName,
      outcome: arenaBattles.outcome,
      result: arenaBattles.result,
      claimedAt: arenaBattles.claimedAt,
      team: arenaBattles.team,
      setup: arenaBattles.setup,
    })
    .from(arenaBattles)
    .innerJoin(playerProfiles, eq(playerProfiles.userId, arenaBattles.ownerId))
    .where(and(eq(arenaBattles.arenaId, arena.id), isNotNull(arenaBattles.claimedAt)))
    .orderBy(desc(arenaBattles.claimedAt))
    .limit(JOURNAL_SIZE);
  return rows.map((r) => {
    const result = r.result as StoredArenaBattleResult | null;
    // Les Pokémon de l'arène tombent dans l'ordre : les `defeated` premiers ont été vaincus.
    const defeated = result?.defeated ?? 0;
    const knockedOut = new Set(result?.knockedOut ?? []);
    return {
      id: r.id,
      challengerName: r.challengerName,
      outcome: r.outcome === 'win' ? 'loss' : 'win',
      renownDelta: result?.championRenownDelta ?? 0,
      at: r.claimedAt!.toISOString(),
      challengerTeam: r.setup.team.map((f, i) =>
        defenseFighter(f, knockedOut.has(r.team[i] ?? '')),
      ),
      championTeam: r.setup.enemies.map((f, i) => defenseFighter(f, i < defeated)),
    };
  });
}

/** Le champion a lu son journal : la pastille de l'onglet s'éteint. */
export async function markArenaJournalSeen(db: Db, userId: string, now: Date): Promise<void> {
  await db.update(arenas).set({ journalSeenAt: now }).where(eq(arenas.ownerId, userId));
}
