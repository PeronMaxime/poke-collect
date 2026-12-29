import { describe, expect, it } from 'vitest';
import { orderedSlots, withShownOrder } from './slotOrder';

describe('orderedSlots', () => {
  it('suit les numéros sans ordre enregistré', () => {
    expect(orderedSlots([], 3)).toEqual([0, 1, 2]);
  });

  it('garde l’ordre choisi et met les nouveaux emplacements à la suite', () => {
    expect(orderedSlots([2, 0, 1], 5)).toEqual([2, 0, 1, 3, 4]);
  });

  it('ignore les emplacements disparus, en double ou illisibles', () => {
    expect(orderedSlots([4, 1, 1, -1, 0.5, 0], 2)).toEqual([1, 0]);
  });
});

describe('withShownOrder', () => {
  it('déplace les cartes sans changer le rang des emplacements libres', () => {
    expect(withShownOrder([0, 1, 2, 3], [3, 0, 2])).toEqual([3, 1, 0, 2]);
  });
});
