/**
 * Échelle de la barre des souterrains et de la cage de l'ascenseur (fenêtre de départ) : les zones
 * de la fouille (`undergroundZones`, de la minute 0 à la durée maximale), de même taille à l'écran (les deux heures des Galeries restent aussi
 * lisibles que le long Cœur de la Terre). Dans une zone, la position suit la durée en ligne droite.
 * L'ascenseur ne s'arrête que là où tombe un coup de pioche de l'équipe (`digStops`) : la descente
 * place les zones, la cadence place les arrêts.
 */
import type { UndergroundZone } from '@poke/game-core';

/** Position (0 à 1) d'une minute de la fouille sur la barre ; hors plage : ramenée au bord. */
export function minutesToPosition(zones: readonly UndergroundZone[], minutes: number): number {
  const n = zones.length;
  const i = zones.findIndex((z) => minutes < z.to);
  if (i === -1) return 1;
  const zone = zones[i]!;
  const span = zone.to - zone.from;
  const frac = span > 0 ? Math.max(0, (minutes - zone.from) / span) : 0;
  return (i + frac) / n;
}

/** L'arrêt (`stops` : durées croissantes) le plus proche d'une durée, le plus court à égalité. */
export function nearestStop(stops: readonly number[], minutes: number): number {
  return stops.reduce((best, s) => (Math.abs(s - minutes) < Math.abs(best - minutes) ? s : best));
}

/**
 * Durée d'une position (0 à 1) de la barre : l'arrêt de l'ascenseur le plus proche (`stops` :
 * durées croissantes où tombe un coup de pioche, bornes comprises, voir `digStops`).
 */
export function positionToMinutes(
  zones: readonly UndergroundZone[],
  position: number,
  stops: readonly number[],
): number {
  const n = zones.length;
  const p = Math.min(1, Math.max(0, position)) * n;
  const i = Math.min(n - 1, Math.floor(p));
  const zone = zones[i]!;
  return nearestStop(stops, zone.from + (p - i) * (zone.to - zone.from));
}

/**
 * Premiers arrêts de chaque étape : pour chacune, le premier arrêt après son entrée et jusqu'à sa
 * sortie (le premier coup de pioche qui y tombe ; aucun si l'équipe la traverse sans y creuser),
 * sans doublon, croissants.
 */
function zoneFirstStops(zones: readonly UndergroundZone[], stops: readonly number[]): number[] {
  const firsts = zones.flatMap((z) => stops.find((s) => s > z.from && s <= z.to) ?? []);
  return [...new Set(firsts)];
}

/**
 * Durée après une touche sur la cage de l'ascenseur (curseur vertical : descendre allonge la
 * fouille) : flèches = arrêt suivant ou précédent (coup de pioche), Page ↓/↑ = premier coup de
 * pioche de l'étape suivante ou précédente, Début/Fin = bornes ; null pour une autre touche.
 */
export function keyedMinutes(
  key: string,
  minutes: number,
  zones: readonly UndergroundZone[],
  stops: readonly number[],
): number | null {
  const min = stops[0]!;
  const max = stops[stops.length - 1]!;
  const firsts = zoneFirstStops(zones, stops);
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return stops.find((s) => s > minutes) ?? max;
    case 'ArrowUp':
    case 'ArrowLeft':
      return stops.findLast((s) => s < minutes) ?? min;
    case 'PageDown':
      return firsts.find((s) => s > minutes) ?? max;
    case 'PageUp':
      return firsts.findLast((s) => s < minutes) ?? min;
    case 'Home':
      return min;
    case 'End':
      return max;
    default:
      return null;
  }
}

/** Une graduation de la cage : sa durée, sa position (0 à 1) et si elle marque l'entrée d'une étape. */
export interface ShaftTick {
  minutes: number;
  position: number;
  major: boolean;
}

/**
 * Graduations de la cage de l'ascenseur, toutes sur un arrêt (`stops`, coups de pioche), jamais
 * sur l'entrée d'une étape (marquée par le bord de sa bande) : le dernier arrêt (majeure), puis les
 * autres, gardés seulement à `gap` (fraction de la hauteur) au moins des autres, pour que leurs
 * étiquettes ne se chevauchent pas. Triées de haut en bas.
 */
export function shaftTicks(
  zones: readonly UndergroundZone[],
  stops: readonly number[],
  gap = 0.05,
): ShaftTick[] {
  const at = (minutes: number, major: boolean) => ({
    minutes,
    position: minutesToPosition(zones, minutes),
    major,
  });
  const ticks = [at(stops[stops.length - 1]!, true)];
  for (const m of stops) {
    const tick = at(m, false);
    if (ticks.every((t) => Math.abs(t.position - tick.position) >= gap)) ticks.push(tick);
  }
  return ticks.sort((a, b) => a.minutes - b.minutes);
}
