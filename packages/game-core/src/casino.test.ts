import { describe, expect, it } from 'vitest';
import { DEFAULT_CASINO_SETTINGS } from '@poke/content';
import type { CasinoSettings } from '@poke/content';
import { casinoPokemon, coinsPrice, slotReturnRate, slotWins, spinSlots } from './casino';
import type { SlotGrid } from './casino';
import { testContext } from './test-helpers';

const settings = DEFAULT_CASINO_SETTINGS;

describe('Machine à sous', () => {
  it('rend 97 % des mises en moyenne avec les réglages par défaut', () => {
    expect(slotReturnRate(settings)).toBeCloseTo(0.97, 10);
  });

  it('donne le même tirage pour la même graine', () => {
    expect(spinSlots(settings, 42, 5)).toEqual(spinSlots(settings, 42, 5));
    expect(spinSlots(settings, 42, 5).grid).toHaveLength(3);
    expect(spinSlots(settings, 42, 5).grid.every((row) => row.length === 3)).toBe(true);
  });

  it('paie chaque ligne de trois symboles identiques, diagonales comprises', () => {
    const grid: SlotGrid = [
      ['seven', 'berry', 'big-nugget'],
      ['berry', 'seven', 'berry'],
      ['big-mushroom', 'berry', 'seven'],
    ];
    expect(slotWins(settings, grid, 10)).toEqual([
      { line: 'diagonal-down', symbol: 'seven', coins: 1500 },
    ]);
  });

  it('cumule plusieurs lignes gagnantes à la fois', () => {
    const full: SlotGrid = [0, 1, 2].map(() => ['berry', 'berry', 'berry']);
    const wins = slotWins(settings, full, 5);
    expect(wins.map((w) => w.line)).toEqual([
      'top',
      'middle',
      'bottom',
      'diagonal-down',
      'diagonal-up',
    ]);
    expect(wins.reduce((s, w) => s + w.coins, 0)).toBe(25);
  });

  it('ne compte pas une ligne de symbole sans gain', () => {
    const free: CasinoSettings = {
      ...settings,
      symbols: { ...settings.symbols, berry: { weight: 8, payout: 0 } },
    };
    const full: SlotGrid = [0, 1, 2].map(() => ['berry', 'berry', 'berry']);
    expect(slotWins(free, full, 1)).toEqual([]);
  });

  it('se rapproche du taux calculé sur un grand nombre de parties', () => {
    let bet = 0;
    let won = 0;
    for (let seed = 0; seed < 200_000; seed++) {
      bet += 1;
      won += spinSlots(settings, seed, 1).won;
    }
    expect(won / bet).toBeGreaterThan(0.93);
    expect(won / bet).toBeLessThan(1.01);
  });
});

describe('Jetons et lots', () => {
  it('fait payer chaque jeton au prix réglé', () => {
    expect(coinsPrice(settings, 30)).toBe(30_000);
  });

  it('tire le Pokémon d’un lot au niveau réglé', () => {
    const porygon = casinoPokemon(testContext(), { speciesId: 137, level: 5 }, 7);
    expect(porygon).toMatchObject({ speciesId: 137, level: 5 });
  });
});
