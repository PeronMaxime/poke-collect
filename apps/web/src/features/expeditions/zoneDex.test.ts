import { describe, expect, it } from 'vitest';
import { announcedPokemonState, zonePokemonState } from './zoneDex';
import type { ZoneDex } from './zoneDex';

/** Vus : 1 à 4 ; capturés : 2 à 4 (3 en chromatique) ; de l'espèce 1, seule la forme 100. */
const dex: ZoneDex = {
  seen: new Set([1, 2, 3, 4]),
  caught: new Set([2, 3, 4]),
  caughtForms: new Set([100, 101]),
  caughtShiny: new Set([3]),
  caughtShinyForms: new Set([101]),
};

describe('zonePokemonState', () => {
  it('ombre, gris, couleur, puis chromatique selon le Pokédex', () => {
    const state = (speciesId: number) => zonePokemonState(dex, { speciesId, formId: null });
    expect([9, 1, 2, 3].map(state)).toEqual(['unseen', 'seen', 'caught', 'shiny']);
  });
  it('une forme se capture à part, mais se reconnaît avec son espèce', () => {
    const state = (speciesId: number, formId: number) =>
      zonePokemonState(dex, { speciesId, formId });
    expect(state(1, 100)).toBe('caught');
    expect(state(4, 101)).toBe('shiny');
    // Espèce capturée, pas cette forme : grisée.
    expect(state(2, 102)).toBe('seen');
    expect(state(9, 109)).toBe('unseen');
  });
});

describe('announcedPokemonState', () => {
  it('jamais en ombre ni en chromatique : fuyards et rencontres spéciales sont annoncés', () => {
    const state = (speciesId: number) => announcedPokemonState(dex, { speciesId });
    expect([9, 1, 2, 3].map(state)).toEqual(['seen', 'seen', 'caught', 'caught']);
  });
});
