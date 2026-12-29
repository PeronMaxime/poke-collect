/**
 * Genre d'une zone d'expédition d'après sa condition d'accès, et ordre d'affichage des zones d'une
 * région : les zones spéciales à la suite de celles du même nombre de badges, celles des quêtes à
 * la fin.
 */
import type { UnlockCondition, Zone } from '@poke/content';

/**
 * - `quest` : ouverte par une quête ;
 * - `special` : demande autre chose en plus des badges (Pokédex, dresseur à battre…) ;
 * - `normal` : les autres, y compris celles qu'ouvre une seule condition sans badge, qui sont des
 *   étapes ordinaires de l'aventure (Forêt de Jade, Pont Pépite).
 */
export type ZoneKind = 'normal' | 'special' | 'quest';

/** Conditions simples d'une condition d'accès (une seule, sauf pour un « allOf »). */
const conditionsOf = (unlock: UnlockCondition) =>
  unlock.type === 'allOf' ? unlock.conditions : [unlock];

/** Genre d'une zone, qui donne sa place dans la liste et l'habillage de sa carte. */
export function zoneKind({ unlock }: Pick<Zone, 'unlock'>): ZoneKind {
  const conditions = conditionsOf(unlock);
  if (conditions.some((c) => c.type === 'questStepsDone' || c.type === 'questCompleted')) {
    return 'quest';
  }
  return conditions.length > 1 && conditions.some((c) => c.type !== 'badgeCount')
    ? 'special'
    : 'normal';
}

/** Badges demandés par une zone ; `null` si sa condition n'en parle pas. */
function requiredBadges({ unlock }: Pick<Zone, 'unlock'>): number | null {
  const counts = conditionsOf(unlock).flatMap((c) => (c.type === 'badgeCount' ? c.count : []));
  return counts.length > 0 ? Math.max(...counts) : null;
}

/**
 * Zones d'une région dans leur ordre d'affichage. Les zones ordinaires gardent l'ordre du contenu ;
 * une zone spéciale vient juste après la dernière zone ordinaire qui ne demande pas plus de badges
 * qu'elle (après toutes si elle n'en demande pas : elle s'ouvre après la Ligue) ; les zones de
 * quêtes ferment la liste. À nombre de badges égal, l'ordre du contenu est gardé.
 */
export function orderZones<T extends Pick<Zone, 'unlock'>>(zones: readonly T[]): T[] {
  const normal = zones.filter((z) => zoneKind(z) === 'normal');
  // Une zone ordinaire sans badge (dresseur à battre…) compte comme celle qui la précède.
  let badges = 0;
  const levels = normal.map((z) => (badges = requiredBadges(z) ?? badges));
  const specials = zones
    .filter((z) => zoneKind(z) === 'special')
    .map((zone) => ({ zone, count: requiredBadges(zone) ?? Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.count - b.count);
  const after = new Map<number, T[]>();
  for (const { zone, count } of specials) {
    const index = levels.findLastIndex((level) => level <= count);
    after.set(index, [...(after.get(index) ?? []), zone]);
  }
  return [
    ...(after.get(-1) ?? []),
    ...normal.flatMap((zone, i) => [zone, ...(after.get(i) ?? [])]),
    ...zones.filter((z) => zoneKind(z) === 'quest'),
  ];
}
