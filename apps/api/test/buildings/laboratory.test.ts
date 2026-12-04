import { beforeAll, describe, expect, it } from 'vitest';
import { seedContent } from '@poke/content/seed';
import { trainerProgress } from '@poke/db';
import type {
  FossilRevivalDto,
  InventoryEntryDto,
  LaboratoryResponse,
  PokedexEntryDto,
  PokemonDto,
  ReviveFossilsResponse,
} from '@poke/shared';
import { addItems } from '../../src/game/store';
import { testApi } from '../support/api';

const api = testApi({ start: '2026-10-08T10:00:00Z' });
const { handle, advance, newPlayer } = api;

describe('Laboratoire', () => {
  let call: Awaited<ReturnType<typeof newPlayer>>['call'];
  let userId: string;
  const quantity = async (itemId: string) =>
    (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find((i) => i.itemId === itemId)
      ?.quantity ?? 0;

  beforeAll(async () => {
    ({ call, userId } = await newPlayer('labo@test.fr', 'Conservateur'));
    await addItems(handle.db, userId, [
      { itemId: 'helix-fossil', quantity: 2 },
      { itemId: 'old-amber', quantity: 1 },
    ]);
  });

  it('reste fermé avant le 3e badge de Kanto', async () => {
    const deposit = () => call('POST', '/api/laboratory', { itemId: 'helix-fossil' });
    expect((await deposit()).body).toMatchObject({ error: 'TAB_LOCKED', tab: 'laboratory' });
    // Badges de Pierre, Ondine et Major Bob : le Laboratoire ouvre.
    await handle.db.insert(trainerProgress).values(
      ['pierre', 'ondine', 'major-bob'].map((trainerId) => ({
        ownerId: userId,
        trainerId,
        wins: 1,
      })),
    );
    expect((await call('POST', '/api/laboratory', { itemId: 'poke-ball' })).body).toMatchObject({
      error: 'NOT_A_FOSSIL',
    });
  });

  it('refuse un objet qui n’est pas un fossile, ou absent du sac', async () => {
    expect((await call('POST', '/api/laboratory', { itemId: 'poke-ball' })).body).toMatchObject({
      error: 'NOT_A_FOSSIL',
    });
    expect((await call('POST', '/api/laboratory', { itemId: 'dome-fossil' })).body).toMatchObject({
      error: 'ITEM_MISSING',
    });
  });

  it('consomme le fossile au dépôt, dans la limite des places', async () => {
    const a = await call<FossilRevivalDto>('POST', '/api/laboratory', { itemId: 'helix-fossil' });
    expect(a.status).toBe(201);
    expect(a.body).toMatchObject({ itemId: 'helix-fossil', speciesId: 138 });
    expect(Date.parse(a.body.readyAt) - api.clock.getTime()).toBe(120 * 60_000);
    expect(await quantity('helix-fossil')).toBe(1);

    advance(60);
    expect((await call('POST', '/api/laboratory', { itemId: 'old-amber' })).status).toBe(201);
    // Deux places dans le contenu de test.
    expect((await call('POST', '/api/laboratory', { itemId: 'helix-fossil' })).body).toMatchObject({
      error: 'LABORATORY_FULL',
    });
    const laboratory = await call<LaboratoryResponse>('GET', '/api/laboratory');
    expect(laboratory.body.slots).toBe(2);
    expect(laboratory.body.revivals.map((r) => [r.itemId, r.slotIndex])).toEqual([
      ['helix-fossil', 0],
      ['old-amber', 1],
    ]);
  });

  it('ne restaure rien avant la fin, puis donne le Pokémon', async () => {
    expect((await call('POST', '/api/laboratory/revive')).body).toMatchObject({
      error: 'NO_FOSSIL_READY',
    });
    advance(60);
    const res = await call<ReviveFossilsResponse>('POST', '/api/laboratory/revive');
    expect(res.status).toBe(200);
    expect(res.body.revived).toHaveLength(1);
    expect(res.body.revived[0]).toMatchObject({ speciesId: 138, level: 10, origin: 'fossil' });
    expect(res.body.newSpeciesIds).toEqual([138]);
    // Une seule restauration par fossile.
    expect((await call('POST', '/api/laboratory/revive')).status).toBe(409);

    const pokemon = await call<PokemonDto[]>('GET', '/api/pokemon');
    expect(pokemon.body.some((p) => p.speciesId === 138)).toBe(true);
    const dex = await call<PokedexEntryDto[]>('GET', '/api/pokedex');
    expect(dex.body.find((d) => d.speciesId === 138)?.caught).toBe(true);
    expect((await call<LaboratoryResponse>('GET', '/api/laboratory')).body.revivals).toHaveLength(
      1,
    );

    // La place libérée reprend un fossile (repris aussitôt pour la suite).
    const again = await call<FossilRevivalDto>('POST', '/api/laboratory', {
      itemId: 'helix-fossil',
    });
    expect(again.body).toMatchObject({ slotIndex: 0 });
    expect((await call('DELETE', `/api/laboratory/${again.body.id}`)).status).toBe(200);
  });

  it('rend le fossile repris avant la fin de la restauration', async () => {
    const [amber] = (await call<LaboratoryResponse>('GET', '/api/laboratory')).body.revivals;
    const res = await call<FossilRevivalDto>('DELETE', `/api/laboratory/${amber!.id}`);
    expect(res.status).toBe(200);
    expect(await quantity('old-amber')).toBe(1);
    expect((await call<LaboratoryResponse>('GET', '/api/laboratory')).body.revivals).toHaveLength(
      0,
    );
    expect((await call('DELETE', `/api/laboratory/${amber!.id}`)).status).toBe(404);
  });

  it('les fossiles tombent dans le butin du Mont Sélénite', () => {
    const zone = seedContent.zones.find((z) => z.id === 'mont-selenite')!;
    const table = seedContent.lootTables.find((t) => t.id === zone.lootTableId)!;
    expect(table.entries.map((e) => e.itemId)).toEqual(
      expect.arrayContaining(['helix-fossil', 'dome-fossil', 'old-amber']),
    );
  });
});
