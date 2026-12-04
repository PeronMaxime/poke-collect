/**
 * Échelle de la barre des souterrains et de la cage de l'ascenseur (fenêtre de départ) : les zones
 * de la fouille (`undergroundZones`, de la minute 0 à la durée maximale), de même taille à l'écran (les deux heures des Galeries restent aussi
 * lisibles que le long Cœur de la Terre). Dans une zone, la position suit la durée en ligne droite.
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

/**
 * Durée d'une position (0 à 1) de la barre, arrondie au pas (multiple de `step`) ou au début de
 * zone le plus proche, pour que l'entrée de chaque zone soit toujours atteignable, puis bornée à
 * la plage permise `[min, max]`.
 */
export function positionToMinutes(
  zones: readonly UndergroundZone[],
  position: number,
  step: number,
  bounds: { min: number; max: number },
): number {
  const n = zones.length;
  const p = Math.min(1, Math.max(0, position)) * n;
  const i = Math.min(n - 1, Math.floor(p));
  const zone = zones[i]!;
  const raw = zone.from + (p - i) * (zone.to - zone.from);
  const snapped = Math.round(raw / step) * step;
  const nearestStart = zones.reduce(
    (best, z) => (Math.abs(z.from - raw) < Math.abs(best - raw) ? z.from : best),
    snapped,
  );
  return Math.min(bounds.max, Math.max(bounds.min, nearestStart));
}

/**
 * Durée après une touche sur la cage de l'ascenseur (curseur vertical : descendre allonge la
 * fouille) : flèches = un pas, Page ↓/↑ = entrée de l'étape suivante ou précédente, Début/Fin =
 * bornes ; null pour une autre touche.
 */
export function keyedMinutes(
  key: string,
  minutes: number,
  zones: readonly UndergroundZone[],
  step: number,
  { min, max }: { min: number; max: number },
): number | null {
  const starts = zones.map((z) => z.from).filter((s) => s >= min && s <= max);
  switch (key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return Math.min(max, minutes + step);
    case 'ArrowUp':
    case 'ArrowLeft':
      return Math.max(min, minutes - step);
    case 'PageDown':
      return starts.find((s) => s > minutes) ?? max;
    case 'PageUp':
      return starts.findLast((s) => s < minutes) ?? min;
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
 * Graduations de la cage de l'ascenseur : l'entrée de chaque étape et la durée maximale (majeures),
 * puis les heures pleines de la plage permise, gardées seulement à `gap` (fraction de la hauteur) au
 * moins des autres, pour que leurs étiquettes ne se chevauchent pas. Triées de haut en bas.
 */
export function shaftTicks(
  zones: readonly UndergroundZone[],
  { min, max }: { min: number; max: number },
  gap = 0.05,
): ShaftTick[] {
  const at = (minutes: number, major: boolean) => ({
    minutes,
    position: minutesToPosition(zones, minutes),
    major,
  });
  const ticks = [...zones.map((z) => z.from).filter((m) => m > 0), max].map((m) => at(m, true));
  for (let m = Math.ceil(min / 60) * 60; m < max; m += 60) {
    const tick = at(m, false);
    if (ticks.every((t) => Math.abs(t.position - tick.position) >= gap)) ticks.push(tick);
  }
  return ticks.sort((a, b) => a.minutes - b.minutes);
}
