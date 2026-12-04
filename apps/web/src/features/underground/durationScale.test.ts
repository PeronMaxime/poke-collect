/**
 * Échelle de la barre des souterrains : aller-retour durée ↔ position sur des zones de même largeur.
 */
import { describe, expect, it } from 'vitest';
import { undergroundZones } from '@poke/game-core';
import { keyedMinutes, minutesToPosition, positionToMinutes, shaftTicks } from './durationScale';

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
const bounds = { min: 60, max: 1440 };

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

  it('revient à la durée, arrondie au pas, bornée à la plage permise', () => {
    expect(positionToMinutes(zones, 0, 60, bounds)).toBe(60);
    expect(positionToMinutes(zones, 1 / 6, 60, bounds)).toBe(60);
    expect(positionToMinutes(zones, 1 / 3, 60, bounds)).toBe(120);
    expect(positionToMinutes(zones, 5 / 6, 60, bounds)).toBe(1020);
    expect(positionToMinutes(zones, 1, 60, bounds)).toBe(1440);
    expect(positionToMinutes(zones, -1, 60, bounds)).toBe(60);
    expect(positionToMinutes(zones, 2, 60, bounds)).toBe(1440);
  });

  it('préfère le début d’une zone quand il est plus proche que le pas', () => {
    const odd = undergroundZones({ ...settings, tiers: [tier('a', 1, 0), tier('b', 2, 250)] });
    expect(positionToMinutes(odd, minutesToPosition(odd, 250), 60, bounds)).toBe(250);
  });
});

describe('cage de l’ascenseur', () => {
  const zones = undergroundZones(settings);

  it('descend d’un pas avec ↓, saute d’étape avec Page ↓/↑, bornée', () => {
    expect(keyedMinutes('ArrowDown', 480, zones, 60, bounds)).toBe(540);
    expect(keyedMinutes('ArrowUp', 60, zones, 60, bounds)).toBe(60);
    expect(keyedMinutes('PageDown', 480, zones, 60, bounds)).toBe(600);
    expect(keyedMinutes('PageUp', 480, zones, 60, bounds)).toBe(120);
    expect(keyedMinutes('PageDown', 900, zones, 60, bounds)).toBe(1440);
    expect(keyedMinutes('End', 60, zones, 60, bounds)).toBe(1440);
    expect(keyedMinutes('a', 60, zones, 60, bounds)).toBeNull();
  });

  it('gradue l’entrée de chaque étape, la fin et les heures qui ont la place', () => {
    const ticks = shaftTicks(zones, bounds);
    expect(ticks.filter((t) => t.major).map((t) => t.minutes)).toEqual([120, 600, 1440]);
    expect(ticks[0]).toMatchObject({ minutes: 60, major: false });
    const positions = ticks.map((t) => t.position);
    positions.slice(1).forEach((p, i) => expect(p - positions[i]!).toBeGreaterThanOrEqual(0.05));
  });
});
