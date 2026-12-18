import type { Db } from '@poke/db';
import type { ArenasResponse } from '@poke/shared';
import type { ContentCache } from '../../content-cache';
import { requireStartedProfile } from '../expeditions';
import { arenaRatings, findOwnArena, toMyArenaDto } from './common';
import {
  activeArenaBattle,
  championName,
  lastArenaBattle,
  lastArenaBattleEnd,
  toArenaBattleDto,
} from './battle';
import type { ArenaBattleRow } from './battle';

/**
 * Arènes des joueurs (onglet « Arènes ») : chaque joueur tient au plus une arène, une équipe de
 * ses Pokémon (réservés) qu'il ouvre ou non aux défis ; les autres l'affrontent contre
 * l'ordinateur. Lire dans l'ordre : `common.ts` (renommées, son arène), `team.ts` (équipe de son
 * arène), `list.ts` (arènes à défier, journal), `battle.ts` (combat), `claim.ts` (règlement).
 */

export { arenaJournal, arenaList, markArenaJournalSeen } from './list';
export { saveArena } from './team';
export {
  fleeArenaBattle,
  markArenaResultSeen,
  startArenaBattle,
  switchArenaMember,
  useArenaItem,
} from './battle';
export { claimArenaBattle, settleFinishedArenaBattle } from './claim';
export { arenaRatings, toMyArenaDto } from './common';

/** Un combat d'arène tel que le jeu le reçoit (nom du champion relu). */
export async function arenaBattleDto(db: Db, row: ArenaBattleRow) {
  return toArenaBattleDto(row, await championName(db, row.arenaId));
}

/**
 * Tout ce qu'affiche l'onglet, hors liste des arènes et journal : renommées, son arène, combat en
 * cours, dernier résultat, repos.
 */
export async function arenasState(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<ArenasResponse> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const [ratings, own, active, last, lastEnd] = await Promise.all([
    arenaRatings(db, ctx, userId),
    findOwnArena(db, userId),
    activeArenaBattle(db, userId),
    lastArenaBattle(db, userId),
    lastArenaBattleEnd(db, userId),
  ]);
  const cooldownEnd = lastEnd
    ? new Date(lastEnd.getTime() + ctx.balance.arenas.cooldownMinutes * 60_000)
    : null;
  return {
    serverTime: now.toISOString(),
    ratings,
    arena: own ? await toMyArenaDto(db, own) : null,
    active: active ? await arenaBattleDto(db, active) : null,
    last: last ? await arenaBattleDto(db, last) : null,
    cooldownUntil: cooldownEnd && cooldownEnd > now ? cooldownEnd.toISOString() : null,
  };
}
