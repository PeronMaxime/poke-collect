import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { seedContent } from '@poke/content/seed';
import { pokemon } from '@poke/db';
import type { PokemonInstance } from '@poke/game-core';
import type {
  EvolveResponse,
  InventoryEntryDto,
  PokedexFormEntryDto,
  PokemonDto,
  TransferPokemonResponse,
} from '@poke/shared';
import { addItems, insertPokemon } from '../../src/game/store';
import { testApi } from '../support/api';

const api = testApi({ start: '2026-10-15T10:00:00Z' });
const { handle, signUp, client } = api;

const MEGA_X = 10034;

async function give(userId: string, speciesId: number) {
  const instance: PokemonInstance = {
    speciesId,
    level: 50,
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

describe('Méga-Évolution au PC', () => {
  let call: ReturnType<typeof client>;
  let userId: string;
  let starter: PokemonDto;

  const gems = async () =>
    (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find(
      (i) => i.itemId === 'charizardite-x',
    )?.quantity ?? 0;

  beforeAll(async () => {
    const signed = await signUp('mega@example.com');
    userId = signed.userId;
    call = client(signed.cookie);
    expect((await call('POST', '/api/profile', { trainerName: 'Mega' })).status).toBe(201);
    starter = (await call<PokemonDto>('POST', '/api/starter', { speciesId: 1 })).body;
  });

  it('Méga-Évolue une femelle à la forme propre, qui la retrouve sans sa gemme', async () => {
    const PYROAR_FEMALE = 110551;
    const { id } = await give(userId, 668);
    await handle.db
      .update(pokemon)
      .set({ gender: 'female', formId: PYROAR_FEMALE })
      .where(eq(pokemon.id, id));
    await addItems(handle.db, userId, [{ itemId: 'pyroarite', quantity: 1 }]);
    const mega = await call<EvolveResponse>('POST', `/api/pokemon/${id}/mega`, {
      itemId: 'pyroarite',
    });
    expect(mega.status, JSON.stringify(mega.body)).toBe(200);
    expect(mega.body.pokemon).toMatchObject({ formId: 10295, megaStone: 'pyroarite' });
    const reverted = await call<PokemonDto>('DELETE', `/api/pokemon/${id}/mega`);
    expect(reverted.body).toMatchObject({ formId: PYROAR_FEMALE, megaStone: null });
  });

  it('Méga-Évolue avec la gemme, deux fois la même espèce, et enregistre la forme au Pokédex', async () => {
    const a = await give(userId, 6);
    const b = await give(userId, 6);
    expect(
      await call('POST', `/api/pokemon/${a.id}/mega`, { itemId: 'charizardite-x' }),
    ).toMatchObject({ status: 409, body: { error: 'ITEM_MISSING' } });

    await addItems(handle.db, userId, [{ itemId: 'charizardite-x', quantity: 2 }]);
    expect(
      await call('POST', `/api/pokemon/${starter.id}/mega`, { itemId: 'charizardite-x' }),
    ).toMatchObject({ status: 400, body: { error: 'WRONG_MEGA_STONE' } });

    const first = await call<EvolveResponse>('POST', `/api/pokemon/${a.id}/mega`, {
      itemId: 'charizardite-x',
    });
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(first.body.pokemon).toMatchObject({ formId: MEGA_X, megaStone: 'charizardite-x' });
    expect(first.body.newFormIds).toEqual([MEGA_X]);
    expect(
      (await call('POST', `/api/pokemon/${a.id}/mega`, { itemId: 'charizardite-x' })).body,
    ).toMatchObject({ error: 'ALREADY_MEGA' });

    const second = await call<EvolveResponse>('POST', `/api/pokemon/${b.id}/mega`, {
      itemId: 'charizardite-x',
    });
    expect(second.body.pokemon.formId).toBe(MEGA_X);
    expect(second.body.newFormIds).toEqual([]);
    expect(await gems()).toBe(0);

    // Un seul Pokémon Méga-Évolué par équipe.
    const zone = seedContent.zones.find(
      (z) => z.regionId === 'kanto' && z.enabled && z.unlock.type === 'always',
    )!;
    const launch = await call<{ error: string; errors: { code: string }[] }>(
      'POST',
      '/api/expeditions',
      {
        zoneId: zone.id,
        team: [a.id, b.id],
        balls: { new: null, shiny: null, caught: null },
        berryItemId: null,
      },
    );
    expect(launch.status).toBe(400);
    expect(launch.body.errors).toContainEqual({ code: 'TOO_MANY_MEGAS', max: 1 });

    // Retour à la normale : la gemme revient, la forme reste au Pokédex.
    const reverted = await call<PokemonDto>('DELETE', `/api/pokemon/${a.id}/mega`);
    expect(reverted.body).toMatchObject({ formId: null, megaStone: null });
    expect(await gems()).toBe(1);
    const forms = await call<PokedexFormEntryDto[]>('GET', '/api/pokedex/forms');
    expect(forms.body.map((f) => f.formId)).toContain(MEGA_X);
    expect((await call('DELETE', `/api/pokemon/${a.id}/mega`)).body).toMatchObject({
      error: 'NOT_MEGA',
    });

    // Un Pokémon transféré rend sa gemme.
    const transfer = await call<TransferPokemonResponse>('POST', '/api/pokemon/transfer', {
      ids: [b.id],
    });
    expect(transfer.status).toBe(200);
    expect(await gems()).toBe(2);
  });
});

describe('Objets de forme au PC', () => {
  const PRIMAL_KYOGRE = 10077;
  const DEOXYS_SPEED = 10003;
  let call: ReturnType<typeof client>;
  let userId: string;

  const owned = async (itemId: string) =>
    (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find((i) => i.itemId === itemId)
      ?.quantity ?? 0;

  beforeAll(async () => {
    const signed = await signUp('formes@example.com');
    userId = signed.userId;
    call = client(signed.cookie);
    expect((await call('POST', '/api/profile', { trainerName: 'Formes' })).status).toBe(201);
    expect((await call('POST', '/api/starter', { speciesId: 1 })).status).toBe(201);
  });

  it('Primo-Kyogre avec l’Orbe Bleu, Deoxys Vitesse avec sa Météorite, objet rendu au retrait', async () => {
    const kyogre = await give(userId, 382);
    const deoxys = await give(userId, 386);
    await addItems(handle.db, userId, [
      { itemId: 'blue-orb', quantity: 1 },
      { itemId: 'meteorite-vitesse', quantity: 1 },
    ]);
    expect(
      await call('POST', `/api/pokemon/${deoxys.id}/mega`, { itemId: 'blue-orb' }),
    ).toMatchObject({ status: 400, body: { error: 'WRONG_MEGA_STONE' } });

    const primal = await call<EvolveResponse>('POST', `/api/pokemon/${kyogre.id}/mega`, {
      itemId: 'blue-orb',
    });
    expect(primal.status, JSON.stringify(primal.body)).toBe(200);
    expect(primal.body.pokemon).toMatchObject({ formId: PRIMAL_KYOGRE, megaStone: 'blue-orb' });
    expect(primal.body.newFormIds).toEqual([PRIMAL_KYOGRE]);
    expect(await owned('blue-orb')).toBe(0);

    const speed = await call<EvolveResponse>('POST', `/api/pokemon/${deoxys.id}/mega`, {
      itemId: 'meteorite-vitesse',
    });
    expect(speed.body.pokemon).toMatchObject({ formId: DEOXYS_SPEED });

    const reverted = await call<PokemonDto>('DELETE', `/api/pokemon/${kyogre.id}/mega`);
    expect(reverted.body).toMatchObject({ formId: null, megaStone: null });
    expect(await owned('blue-orb')).toBe(1);
    const forms = await call<PokedexFormEntryDto[]>('GET', '/api/pokedex/forms');
    expect(forms.body.map((f) => f.formId)).toEqual(
      expect.arrayContaining([PRIMAL_KYOGRE, DEOXYS_SPEED]),
    );
  });
});
