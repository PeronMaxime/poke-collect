import { describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { seedContent } from '@poke/content/seed';
import { assistants, daycareSlots, fossilRevivals } from '@poke/db';
import type {
  AssistantDto,
  DaycareResponse,
  FossilRevivalDto,
  InventoryEntryDto,
  LaboratoryResponse,
  PokemonDto,
} from '@poke/shared';
import { addItems, insertPokemon } from '../../src/game/store';
import { testApi } from '../support/api';

const api = testApi({
  start: '2026-10-07T10:00:00Z',
  content: {
    ...seedContent,
    balance: { ...seedContent.balance, tabUnlocks: {} },
  },
});
const { handle, newPlayer } = api;

async function give(userId: string, speciesId: number) {
  const [row] = await insertPokemon(
    handle.db,
    userId,
    [
      {
        speciesId,
        level: 20,
        xp: 8000,
        ivs: {
          hp: 31,
          attack: 31,
          defense: 31,
          'special-attack': 31,
          'special-defense': 31,
          speed: 31,
        },
        nature: 'hardy',
        ability: 'limber',
        isShiny: false,
        gender: 'genderless',
        happiness: 70,
      },
    ],
    { origin: 'admin', originRegion: null, at: api.clock },
  );
  return row!;
}

describe('places fermées (réglage baissé)', () => {
  it('rend le couple, les objets, les fossiles et les assistants', async () => {
    const { call, userId } = await newPlayer('fermee@test.fr');
    const [a, b, keeper, helperA, helperB] = await Promise.all(
      [10, 11, 12, 13, 14].map((speciesId) => give(userId, speciesId)),
    );
    await addItems(handle.db, userId, [{ itemId: 'helix-fossil', quantity: 2 }]);

    // Une place ouverte, qui ne doit pas bouger, et une au-delà de celles ouvertes.
    const open = await call<FossilRevivalDto>('POST', '/api/laboratory', {
      itemId: 'helix-fossil',
    });
    const closed = await call<FossilRevivalDto>('POST', '/api/laboratory', {
      itemId: 'helix-fossil',
    });
    expect(closed.status).toBe(201);
    await handle.db
      .update(fossilRevivals)
      .set({ slotIndex: 50 })
      .where(eq(fossilRevivals.id, closed.body.id));
    await handle.db.insert(daycareSlots).values({
      ownerId: userId,
      slotIndex: 50,
      parentAId: a!.id,
      parentBId: b!.id,
      heldItemAId: 'helix-fossil',
      startedAt: api.clock,
    });
    await handle.db.insert(assistants).values([
      { ownerId: userId, post: 'laboratory', slotIndex: 0, pokemonId: keeper!.id },
      { ownerId: userId, post: 'laboratory', slotIndex: 51, pokemonId: helperA!.id },
      { ownerId: userId, post: 'daycare', slotIndex: 51, pokemonId: helperB!.id },
    ]);

    const daycare = await call<DaycareResponse>('GET', '/api/daycare');
    expect(daycare.body.pensions).toEqual([]);
    const laboratory = await call<LaboratoryResponse>('GET', '/api/laboratory');
    expect(laboratory.body.revivals.map((r) => r.id)).toEqual([open.body.id]);

    const inventory = await call<InventoryEntryDto[]>('GET', '/api/inventory');
    // Un fossile rendu par le Laboratoire, un objet tenu rendu par la pension.
    expect(inventory.body.find((s) => s.itemId === 'helix-fossil')?.quantity).toBe(2);

    const helpers = await call<AssistantDto[]>('GET', '/api/assistants');
    expect(helpers.body).toEqual([{ post: 'laboratory', slot: 0, pokemonId: keeper!.id }]);

    const pokemon = await call<PokemonDto[]>('GET', '/api/pokemon');
    const busy = (id: string) => pokemon.body.find((p) => p.id === id)?.busy;
    expect([a, b, helperA, helperB].map((p) => busy(p!.id))).toEqual([false, false, false, false]);
    expect(busy(keeper!.id)).toBe(true);
  });

  it('rend tout dès la liste du PC, et une seule fois', async () => {
    const { call, userId } = await newPlayer('parallele@test.fr');
    await addItems(handle.db, userId, [{ itemId: 'helix-fossil', quantity: 1 }]);
    const closed = await call<FossilRevivalDto>('POST', '/api/laboratory', {
      itemId: 'helix-fossil',
    });
    await handle.db
      .update(fossilRevivals)
      .set({ slotIndex: 50 })
      .where(eq(fossilRevivals.id, closed.body.id));

    await Promise.all([
      call('GET', '/api/pokemon'),
      call('GET', '/api/laboratory'),
      call('GET', '/api/daycare'),
    ]);
    const inventory = await call<InventoryEntryDto[]>('GET', '/api/inventory');
    expect(inventory.body.find((s) => s.itemId === 'helix-fossil')?.quantity).toBe(1);
  });
});
