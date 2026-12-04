import { describe, expect, it } from 'vitest';
import { seedContent } from '@poke/content/seed';
import { legendaryBattle } from '@poke/content';
import { inventory } from '@poke/db';
import type {
  InventoryEntryDto,
  LegendaryBattleDto,
  LegendaryBattlesResponse,
  LegendaryCaptureResponse,
} from '@poke/shared';
import { testApi } from '../support/api';

/**
 * Invocations : la Clé de Voûte, utilisée depuis le sac, est consommée et lance un combat contre
 * Spiritomb, réglé comme un combat légendaire (ici affaibli, capture assurée) puis capturé d'une Ball.
 */

const content = structuredClone(seedContent);
const keystone = content.items.find((i) => i.id === 'odd-keystone')!;
keystone.effects = keystone.effects.map((e) =>
  e.type === 'summon'
    ? {
        ...e,
        battle: legendaryBattle({
          level: 2,
          iv: 0,
          hpMultiplier: 1,
          statMultiplier: 0.1,
          timeLimitSeconds: 60,
          captureChance: 100,
        }),
      }
    : e,
);

const api = testApi({ start: '2026-11-30T10:00:00Z', content });
const { handle, advance, newPlayer } = api;

describe('invocations', () => {
  it('Clé de Voûte : consommée au lancement, combat, Ball, Spiritomb capturé', async () => {
    const { call, userId, starter } = await newPlayer('invocation@example.com', 'Invocateur', 7);
    const run = { team: [starter.id], moves: [{ type: 'water', category: 'special' }] };
    const quantity = async (itemId: string) =>
      (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find(
        (i) => i.itemId === itemId,
      )?.quantity ?? 0;
    const summons = async () =>
      (await call<LegendaryBattlesResponse>('GET', '/api/legendary-battles')).body.summons;

    // Sans clé, ou avec un objet qui n'invoque rien : refusé, rien n'est lancé.
    const missing = await call<{ error: string }>('POST', '/api/items/odd-keystone/summon', run);
    expect(missing.body.error).toBe('ITEM_MISSING');
    const notSummon = await call<{ error: string }>('POST', '/api/items/poke-ball/summon', run);
    expect(notSummon.body.error).toBe('NOT_A_SUMMON_ITEM');
    expect(await summons()).toEqual([]);

    await handle.db
      .insert(inventory)
      .values([
        { ownerId: userId, itemId: 'odd-keystone', quantity: 2 },
        { ownerId: userId, itemId: 'poke-ball', quantity: 1 },
      ])
      .onConflictDoNothing();
    const started = await call<LegendaryBattleDto>('POST', '/api/items/odd-keystone/summon', run);
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    expect(started.body).toMatchObject({ questId: null, summonItemId: 'odd-keystone' });
    expect(started.body.setup.enemies).toMatchObject([{ speciesId: 442, level: 2 }]);
    expect(await quantity('odd-keystone')).toBe(1);

    // Un seul combat à la fois : la clé n'est pas prise.
    const busy = await call<{ error: string }>('POST', '/api/items/odd-keystone/summon', run);
    expect(busy.body.error).toBe('BATTLE_BUSY');
    expect(await quantity('odd-keystone')).toBe(1);

    advance(2);
    const won = await call<{ battle: LegendaryBattleDto }>(
      'POST',
      `/api/legendary-battles/${started.body.id}/claim`,
    );
    expect(won.body.battle).toMatchObject({ outcome: 'win', captured: null });
    expect(await summons()).toMatchObject([
      { itemId: 'odd-keystone', attempts: 1, pendingCapture: { id: started.body.id } },
    ]);
    const waiting = await call<{ error: string }>('POST', '/api/items/odd-keystone/summon', run);
    expect(waiting.body.error).toBe('LEGENDARY_AWAITS_BALL');

    const caught = await call<LegendaryCaptureResponse>(
      'POST',
      `/api/legendary-battles/${started.body.id}/capture`,
      { ballItemId: 'poke-ball' },
    );
    expect(caught.status, JSON.stringify(caught.body)).toBe(200);
    expect(caught.body.pokemon).toMatchObject({ speciesId: 442, origin: 'summon', level: 2 });
    expect(await summons()).toMatchObject([{ attempts: 1, pendingCapture: null }]);
    // Une nouvelle clé relance aussitôt une invocation (aucun délai).
    const again = await call<LegendaryBattleDto>('POST', '/api/items/odd-keystone/summon', run);
    expect(again.status, JSON.stringify(again.body)).toBe(201);
    expect(await quantity('odd-keystone')).toBe(0);
  });
});
