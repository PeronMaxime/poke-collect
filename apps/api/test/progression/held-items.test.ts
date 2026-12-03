import { beforeAll, describe, expect, it } from 'vitest';
import { seedContent } from '@poke/content/seed';
import { speciesForms } from '@poke/data';
import type { PokemonInstance } from '@poke/game-core';
import type {
  EvolveResponse,
  HeldItemStockDto,
  InventoryEntryDto,
  PokedexFormEntryDto,
  PokemonDto,
  TransferPokemonResponse,
  UpgradeHeldItemResponse,
  UseItemResponse,
} from '@poke/shared';
import { addItems, insertPokemon } from '../../src/game/store';
import { testApi } from '../support/api';

/**
 * Objets tenus à bonus : donnés au Pokémon depuis le Sac, repris, améliorés sur le Pokémon ou dans
 * le Sac (exemplaires identiques au niveau 1 consommés), rendus au transfert. Un objet de type ne
 * va qu'à un Pokémon de ce type, et revient au joueur si une évolution change le type. Multi-Type :
 * une Plaque d'essai change la forme d'Arceus.
 */

const api = testApi({
  start: '2026-11-26T10:00:00Z',
  content: () => {
    const content = structuredClone(seedContent);
    content.abilities.push({
      id: 'multitype',
      description: '',
      effects: [{ type: 'heldItemType', conditions: [] }],
    });
    return content;
  },
});
const { handle, signUp, client } = api;

async function give(userId: string, speciesId: number) {
  const instance: PokemonInstance = {
    speciesId,
    level: 30,
    xp: 0,
    ivs: {
      hp: 31,
      attack: 31,
      defense: 31,
      'special-attack': 31,
      'special-defense': 31,
      speed: 31,
    },
    nature: 'hardy',
    ability: 'blaze',
    isShiny: false,
    gender: 'male',
    happiness: 70,
  };
  const [row] = await insertPokemon(handle.db, userId, [instance], {
    origin: 'capture',
    originRegion: 'kanto',
    at: api.clock,
  });
  return row!;
}

describe('Objets tenus', () => {
  let call: ReturnType<typeof client>;
  let userId: string;

  const owned = async (itemId: string) =>
    (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find((i) => i.itemId === itemId)
      ?.quantity ?? 0;
  const stock = async () => (await call<HeldItemStockDto[]>('GET', '/api/held-items')).body;

  beforeAll(async () => {
    const signed = await signUp('tenus@example.com');
    userId = signed.userId;
    call = client(signed.cookie);
    expect((await call('POST', '/api/profile', { trainerName: 'Tenus' })).status).toBe(201);
    expect((await call('POST', '/api/starter', { speciesId: 4 })).status).toBe(201);
  });

  it('donne, améliore jusqu’au niveau maximal, reprend et redonne un objet', async () => {
    const p = await give(userId, 4);
    const hold = (itemId: string, level = 1) =>
      call<PokemonDto>('PUT', `/api/pokemon/${p.id}/held-item`, { itemId, level });
    const upgrade = () => call<PokemonDto>('POST', `/api/pokemon/${p.id}/held-item/upgrade`);

    expect(await hold('charcoal')).toMatchObject({ status: 409, body: { error: 'ITEM_MISSING' } });
    expect(await hold('poke-ball')).toMatchObject({
      status: 400,
      body: { error: 'NOT_A_HELD_ITEM' },
    });
    expect(await upgrade()).toMatchObject({ status: 409, body: { error: 'NO_HELD_ITEM' } });

    await addItems(handle.db, userId, [{ itemId: 'charcoal', quantity: 20 }]);
    const held = await hold('charcoal');
    expect(held.status, JSON.stringify(held.body)).toBe(200);
    expect(held.body.heldItem).toEqual({ itemId: 'charcoal', level: 1 });
    expect(await owned('charcoal')).toBe(19);

    // 2, 4, 5 puis 8 exemplaires : 20 en tout pour le niveau 5.
    for (const [level, left] of [
      [2, 17],
      [3, 13],
      [4, 8],
      [5, 0],
    ] as const) {
      const up = await upgrade();
      expect(up.status, JSON.stringify(up.body)).toBe(200);
      expect(up.body.heldItem).toEqual({ itemId: 'charcoal', level });
      expect(await owned('charcoal')).toBe(left);
    }
    expect(await upgrade()).toMatchObject({ status: 409, body: { error: 'HELD_ITEM_MAX_LEVEL' } });

    // Repris : l'exemplaire amélioré attend dans le Sac, à son niveau.
    const removed = await call<PokemonDto>('DELETE', `/api/pokemon/${p.id}/held-item`);
    expect(removed.body.heldItem).toBeNull();
    expect(await stock()).toEqual([{ itemId: 'charcoal', level: 5, quantity: 1 }]);
    expect((await call('DELETE', `/api/pokemon/${p.id}/held-item`)).body).toMatchObject({
      error: 'NO_HELD_ITEM',
    });
    expect(await hold('charcoal', 4)).toMatchObject({ body: { error: 'ITEM_MISSING' } });
    expect((await hold('charcoal', 5)).body.heldItem).toEqual({ itemId: 'charcoal', level: 5 });
    expect(await stock()).toEqual([]);

    // Un autre objet prend sa place : le Charbon revient au Sac.
    await addItems(handle.db, userId, [{ itemId: 'quick-claw', quantity: 1 }]);
    expect((await hold('quick-claw')).body.heldItem).toEqual({ itemId: 'quick-claw', level: 1 });
    expect(await stock()).toEqual([{ itemId: 'charcoal', level: 5, quantity: 1 }]);
    expect(await owned('quick-claw')).toBe(0);

    // Un Pokémon transféré rend son objet.
    const transfer = await call<TransferPokemonResponse>('POST', '/api/pokemon/transfer', {
      ids: [p.id],
    });
    expect(transfer.status).toBe(200);
    expect(await owned('quick-claw')).toBe(1);
  });

  it('améliore un exemplaire du Sac, sans rien perdre quand il en manque', async () => {
    const upgrade = (itemId: string, level: number) =>
      call<UpgradeHeldItemResponse>('POST', '/api/held-items/upgrade', { itemId, level });
    await addItems(handle.db, userId, [{ itemId: 'mystic-water', quantity: 4 }]);

    // L'exemplaire lui-même et 2 autres : 3 pour le niveau 2.
    expect((await upgrade('mystic-water', 1)).body).toEqual({ itemId: 'mystic-water', level: 2 });
    expect(await owned('mystic-water')).toBe(1);
    expect(await stock()).toContainEqual({ itemId: 'mystic-water', level: 2, quantity: 1 });

    // Il en faudrait 4 pour le niveau 3 : rien ne change.
    expect(await upgrade('mystic-water', 2)).toMatchObject({
      status: 409,
      body: { error: 'NOT_ENOUGH_ITEMS' },
    });
    expect(await owned('mystic-water')).toBe(1);
    expect(await stock()).toContainEqual({ itemId: 'mystic-water', level: 2, quantity: 1 });
    expect(await upgrade('mystic-water', 3)).toMatchObject({ body: { error: 'ITEM_MISSING' } });
    expect(await upgrade('mystic-water', 5)).toMatchObject({
      body: { error: 'HELD_ITEM_MAX_LEVEL' },
    });
  });

  it('un objet de type ne va qu’à un Pokémon de ce type ; l’évolution le rend s’il ne l’est plus', async () => {
    const pikachu = await give(userId, 25);
    const eevee = await give(userId, 133);
    await addItems(handle.db, userId, [
      { itemId: 'charcoal', quantity: 1 },
      { itemId: 'silk-scarf', quantity: 1 },
      { itemId: 'water-stone', quantity: 1 },
    ]);
    const hold = (id: string, itemId: string) =>
      call<PokemonDto>('PUT', `/api/pokemon/${id}/held-item`, { itemId, level: 1 });

    expect(await hold(pikachu.id, 'charcoal')).toMatchObject({
      status: 400,
      body: { error: 'CANNOT_HOLD_ITEM' },
    });
    expect(await owned('charcoal')).toBe(1);

    expect((await hold(eevee.id, 'silk-scarf')).status).toBe(200);
    const evolved = await call<EvolveResponse>('POST', `/api/pokemon/${eevee.id}/evolve`, {
      toSpeciesId: 134,
      utcOffsetMinutes: 0,
    });
    expect(evolved.status, JSON.stringify(evolved.body)).toBe(200);
    expect(evolved.body).toMatchObject({
      pokemon: { speciesId: 134, heldItem: null },
      returnedHeldItemId: 'silk-scarf',
    });
    expect(await owned('silk-scarf')).toBe(1);
  });

  it('Multi-Type : la Plaque fait passer Arceus dans la forme de son type, et l’en fait sortir', async () => {
    const fire = speciesForms(493).find((f) => f.name === 'arceus-fire')!.id;
    const arceus = await give(userId, 493);
    const charizard = await give(userId, 6);
    await addItems(handle.db, userId, [
      { itemId: 'flame-plate', quantity: 2 },
      { itemId: 'ability-capsule', quantity: 1 },
    ]);
    const hold = (id: string) =>
      call<PokemonDto>('PUT', `/api/pokemon/${id}/held-item`, { itemId: 'flame-plate', level: 1 });

    // Arrivé sans talent, il tient la Plaque sans changer de type…
    const held = await hold(arceus.id);
    expect(held.status, JSON.stringify(held.body)).toBe(200);
    expect(held.body).toMatchObject({ formId: null, heldItem: { itemId: 'flame-plate' } });

    // … jusqu'à ce que la Pilule Talent lui donne Multi-Type.
    const pill = await call<UseItemResponse>('POST', `/api/pokemon/${arceus.id}/use-item`, {
      itemId: 'ability-capsule',
    });
    expect(pill.status, JSON.stringify(pill.body)).toBe(200);
    expect(pill.body.pokemon).toMatchObject({ ability: 'multitype', formId: fire });
    const forms = (await call<PokedexFormEntryDto[]>('GET', '/api/pokedex/forms')).body;
    expect(forms.map((f) => f.formId)).toContain(fire);

    // Un autre Pokémon ne peut pas la tenir.
    expect(await hold(charizard.id)).toMatchObject({
      status: 400,
      body: { error: 'CANNOT_HOLD_ITEM' },
    });

    const removed = await call<PokemonDto>('DELETE', `/api/pokemon/${arceus.id}/held-item`);
    expect(removed.body).toMatchObject({ formId: null, heldItem: null });
    expect((await hold(arceus.id)).body).toMatchObject({ formId: fire });
  });
});
