import { describe, expect, it } from 'vitest';
import type { UnlockCondition } from '@poke/content';
import { orderZones, zoneKind } from './zoneOrder';

type Simple = Exclude<UnlockCondition, { type: 'allOf' }>;
const badges = (count: number): Simple => ({ type: 'badgeCount', count, regionId: 'kanto' });
const dex: Simple = { type: 'regionDexPercent', regionId: 'kanto', percent: 20 };
const beaten: Simple = { type: 'trainerDefeated', trainerId: 'campeur-leo' };
const quest: Simple = { type: 'questStepsDone', questId: 'mew', count: 2 };
const all = (...conditions: Simple[]): UnlockCondition => ({ type: 'allOf', conditions });

const zone = (id: string, unlock: UnlockCondition) => ({ id, unlock });
const order = (...zones: ReturnType<typeof zone>[]) => orderZones(zones).map((z) => z.id);

describe('zoneKind', () => {
  it('distingue zones ordinaires, spéciales et de quêtes', () => {
    expect(zoneKind(zone('a', { type: 'always' }))).toBe('normal');
    expect(zoneKind(zone('a', badges(2)))).toBe('normal');
    // Une seule condition, même sans badge : une étape ordinaire de l'aventure.
    expect(zoneKind(zone('a', dex))).toBe('normal');
    expect(zoneKind(zone('a', all(badges(2), dex)))).toBe('special');
    expect(zoneKind(zone('a', all(beaten, dex)))).toBe('special');
    expect(zoneKind(zone('a', quest))).toBe('quest');
    expect(zoneKind(zone('a', all(badges(8), quest)))).toBe('quest');
  });
});

describe('orderZones', () => {
  it('place une zone spéciale après les zones du même nombre de badges', () => {
    expect(
      order(
        zone('route-1', { type: 'always' }),
        zone('cave-taupiqueur', badges(2)),
        zone('routes-9-10', badges(3)),
        zone('reserve-chen', all(badges(2), dex)),
      ),
    ).toEqual(['route-1', 'cave-taupiqueur', 'reserve-chen', 'routes-9-10']);
  });

  it('compte une zone ordinaire sans badge comme celle qui la précède', () => {
    expect(
      order(
        zone('mont-selenite', badges(1)),
        zone('pont-pepite', beaten),
        zone('cap-azuria', badges(2)),
        zone('speciale', all(badges(1), dex)),
      ),
    ).toEqual(['mont-selenite', 'pont-pepite', 'speciale', 'cap-azuria']);
  });

  it('met les zones d’après la Ligue puis celles des quêtes à la fin', () => {
    expect(
      order(
        zone('centrale', quest),
        zone('apres-ligue', all(beaten, dex)),
        zone('speciale-8', all(badges(8), dex)),
        zone('route-victoire', badges(8)),
      ),
    ).toEqual(['route-victoire', 'speciale-8', 'apres-ligue', 'centrale']);
  });

  it('garde une zone spéciale sans zone ordinaire avant elle', () => {
    expect(order(zone('b', badges(3)), zone('a', all(badges(1), dex)))).toEqual(['a', 'b']);
  });
});
