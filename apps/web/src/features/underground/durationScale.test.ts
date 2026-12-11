/**
 * Échelle de la barre des souterrains : aller-retour durée ↔ position sur des zones de même largeur,
 * arrêts de l'ascenseur.
 */
import { describe, expect, it } from 'vitest';
import { undergroundZones } from '@poke/game-core';
import {
  keyedMinutes,
  minutesToPosition,
  nearestStop,
  positionToMinutes,
  shaftTicks,
} from './durationScale';

const tier = (id: string, level: number, minMinutes: number) => ({
  id,
  name: id,
  level,
  minMinutes,
  lootTableId: `butin-${id}`,
});

const settings = {
  maxMinutes: 1440,
  tiers: [tier('galeries', 1, 0), tier('profondeurs', 2, 120), tier('coeur', 3, 600)],
};
/** Arrêts sans talent de cadence : toutes les heures, de 1 h à 24 h. */
const hours = Array.from({ length: 24 }, (_, i) => (i + 1) * 60);

describe('position sur la barre', () => {
  const zones = undergroundZones(settings);

  it('donne la même largeur à chaque zone', () => {
    expect(minutesToPosition(zones, 0)).toBe(0);
    expect(minutesToPosition(zones, 60)).toBeCloseTo(1 / 6);
    expect(minutesToPosition(zones, 120)).toBeCloseTo(1 / 3);
    expect(minutesToPosition(zones, 600)).toBeCloseTo(2 / 3);
    expect(minutesToPosition(zones, 1020)).toBeCloseTo(5 / 6);
    expect(minutesToPosition(zones, 1440)).toBe(1);
  });

  it('revient à la durée de l’arrêt le plus proche', () => {
    expect(positionToMinutes(zones, 0, hours)).toBe(60);
    expect(positionToMinutes(zones, 1 / 6, hours)).toBe(60);
    expect(positionToMinutes(zones, 1 / 3, hours)).toBe(120);
    expect(positionToMinutes(zones, 5 / 6, hours)).toBe(1020);
    expect(positionToMinutes(zones, 1, hours)).toBe(1440);
    expect(positionToMinutes(zones, -1, hours)).toBe(60);
    expect(positionToMinutes(zones, 2, hours)).toBe(1440);
  });

  it('ne s’arrête pas à l’entrée d’une zone qui ne tombe pas sur un coup de pioche', () => {
    // Descente +50 % : Profondeurs à 80 min ; arrêts toutes les heures.
    const fast = undergroundZones(settings, 50);
    expect(positionToMinutes(fast, minutesToPosition(fast, 80), hours)).toBe(60);
    expect(nearestStop(hours, 90)).toBe(60);
    expect(nearestStop(hours, 91)).toBe(120);
  });
});

describe('cage de l’ascenseur', () => {
  const zones = undergroundZones(settings);

  it('descend d’un coup de pioche avec ↓, saute d’étape avec Page ↓/↑, bornée', () => {
    expect(keyedMinutes('ArrowDown', 480, zones, hours)).toBe(540);
    expect(keyedMinutes('ArrowUp', 60, zones, hours)).toBe(60);
    expect(keyedMinutes('PageDown', 480, zones, hours)).toBe(660);
    expect(keyedMinutes('PageUp', 480, zones, hours)).toBe(180);
    expect(keyedMinutes('PageDown', 900, zones, hours)).toBe(1440);
    expect(keyedMinutes('End', 60, zones, hours)).toBe(1440);
    expect(keyedMinutes('a', 60, zones, hours)).toBeNull();
    // Arrêts toutes les 40 min (cadence +50 %).
    const fast = [60, ...Array.from({ length: 34 }, (_, i) => 80 + i * 40), 1440];
    expect(keyedMinutes('ArrowDown', 60, zones, fast)).toBe(80);
    expect(keyedMinutes('ArrowDown', 80, zones, fast)).toBe(120);
  });

  it('ne gradue que des arrêts : la fin, puis ceux qui ont la place', () => {
    const ticks = shaftTicks(zones, hours);
    expect(ticks.filter((t) => t.major).map((t) => t.minutes)).toEqual([1440]);
    expect(ticks[0]).toMatchObject({ minutes: 60, major: false });
    expect(ticks.every((t) => hours.includes(t.minutes))).toBe(true);
    const positions = ticks.map((t) => t.position);
    positions.slice(1).forEach((p, i) => expect(p - positions[i]!).toBeGreaterThanOrEqual(0.05));
    // Piège Sable : rien sur 2 h ni 10 h, entrées des étapes où aucun coup ne tombe.
    const trap = [46, 91, 136, 181, 226, 271, 316, 361, 406, 452, 497, 542, 587, 632];
    expect(shaftTicks(zones, trap).map((t) => t.minutes)).not.toContain(120);
  });
});
