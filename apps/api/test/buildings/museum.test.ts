import { beforeAll, describe, expect, it } from 'vitest';
import { seedContent } from '@poke/content/seed';
import { createGameContext, museumPages, playableContent } from '@poke/game-core';
import type {
  DepositMuseumItemResponse,
  InventoryEntryDto,
  MuseumResponse,
  ProgressionResponse,
} from '@poke/shared';
import { addItems } from '../../src/game/store';
import { testApi } from '../support/api';

const api = testApi({ start: '2026-12-03T10:00:00Z' });
const { handle, newPlayer } = api;

const ctx = createGameContext(playableContent({ versionId: 1, ...seedContent }));
const artifacts = museumPages(ctx).find((p) => p.category === 'artifact')!.itemIds;

describe('Musée', () => {
  let call: Awaited<ReturnType<typeof newPlayer>>['call'];
  let userId: string;
  const deposit = (itemId: string) =>
    call<DepositMuseumItemResponse & { error?: string }>('POST', '/api/museum/deposit', {
      itemId,
    });
  const quantity = async (itemId: string) =>
    (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find((i) => i.itemId === itemId)
      ?.quantity ?? 0;

  beforeAll(async () => {
    ({ call, userId } = await newPlayer('musee@test.fr', 'Conservatrice'));
  });

  it('commence vide', async () => {
    const res = await call<MuseumResponse>('GET', '/api/museum');
    expect(res.body).toEqual({ depositedItemIds: [] });
  });

  it('refuse un objet qu’aucune page ne demande, ou absent du sac', async () => {
    expect((await deposit('guild-chest-gold')).body.error).toBe('NOT_IN_MUSEUM');
    expect((await deposit('inconnu')).body.error).toBe('NOT_IN_MUSEUM');
    const missing = await deposit(artifacts[0]!);
    expect(missing.status).toBe(409);
    expect(missing.body.error).toBe('ITEM_MISSING');
    expect((await call<MuseumResponse>('GET', '/api/museum')).body.depositedItemIds).toEqual([]);
  });

  it('expose un exemplaire, une seule fois, pour toujours', async () => {
    const [first] = artifacts;
    await addItems(handle.db, userId, [{ itemId: first!, quantity: 3 }]);
    const res = await deposit(first!);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toEqual({ itemId: first, completedPage: null });
    expect(await quantity(first!)).toBe(2);
    const again = await deposit(first!);
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('ALREADY_DEPOSITED');
    expect(await quantity(first!)).toBe(2);
    expect((await call<MuseumResponse>('GET', '/api/museum')).body.depositedItemIds).toEqual([
      first,
    ]);
  });

  it('donne le bonus d’argent de la page au dépôt qui la remplit', async () => {
    const rest = artifacts.slice(1);
    await addItems(
      handle.db,
      userId,
      rest.map((itemId) => ({ itemId, quantity: 1 })),
    );
    for (const id of rest.slice(0, -1)) {
      expect((await deposit(id)).body.completedPage).toBeNull();
    }
    expect((await deposit(rest.at(-1)!)).body.completedPage).toBe('artifact');
    const progression = await call<ProgressionResponse>('GET', '/api/progression');
    expect(progression.body.bonuses.money).toBeCloseTo(1.05);
    expect(progression.body.claims.map((c) => `${c.kind}:${c.rewardId}`)).toEqual([
      'museum:artifact',
    ]);
  });
});
