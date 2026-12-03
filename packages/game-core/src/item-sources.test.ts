import { describe, expect, it } from 'vitest';
import { itemSources } from './item-sources';
import { testContext } from './test-helpers';

const NOW = Date.parse('2026-11-27T12:00:00Z');

describe('itemSources', () => {
  it('liste la boutique, les butins et l’inventaire de départ', () => {
    const ctx = testContext((c) => {
      c.lootTables.push({
        id: 'test-butin',
        name: 'Test',
        entries: [{ itemId: 'poke-ball', chance: 0.5, min: 1, max: 3 }],
      });
      c.zones[0]!.lootTableId = 'test-butin';
      c.trainers[0]!.lootTableId = 'test-butin';
      c.trainers[0]!.lootRolls = 2;
    });
    const kinds = itemSources(ctx, 'poke-ball', NOW).map((s) => s.kind);
    expect(kinds).toContain('shop');
    expect(kinds).toContain('zone');
    expect(kinds).toContain('trainer');
    expect(kinds.at(-1)).toBe('start');
    const trainer = itemSources(ctx, 'poke-ball', NOW).find((s) => s.kind === 'trainer');
    expect(trainer).toMatchObject({ rolls: 2, loot: { chance: 0.5 } });
  });

  it('écarte les articles désactivés ou dont la vente est finie', () => {
    const ctx = testContext((c) => {
      for (const e of c.shopEntries) {
        if (e.itemId !== 'poke-ball') continue;
        e.availableUntil = '2026-11-01T00:00:00Z';
      }
    });
    expect(itemSources(ctx, 'poke-ball', NOW).some((s) => s.kind === 'shop')).toBe(false);
  });

  it('donne l’étape d’un objet de quête et les récompenses', () => {
    const ctx = testContext((c) => {
      const quest = c.quests[0]!;
      quest.steps[0]!.condition = {
        type: 'questItem',
        itemId: 'rare-candy',
        count: 3,
        zoneId: c.zones[0]!.id,
        chance: 10,
        memberType: null,
        memberCount: 0,
        minMemberPower: 0,
      } as (typeof quest.steps)[0]['condition'];
      quest.rewards.items = [{ itemId: 'rare-candy', quantity: 2 }];
    });
    const sources = itemSources(ctx, 'rare-candy', NOW);
    expect(sources).toContainEqual(expect.objectContaining({ kind: 'questItem', stepIndex: 0 }));
    expect(sources).toContainEqual(expect.objectContaining({ kind: 'questReward', quantity: 2 }));
  });

  it('relie un coffre de guilde aux quêtes de guilde, une baie à la ferme', () => {
    const ctx = testContext();
    const gold = itemSources(ctx, 'guild-chest-gold', NOW).find((s) => s.kind === 'guildQuest');
    expect(gold).toEqual({
      kind: 'guildQuest',
      rarity: 'gold',
      tiers: [{ period: 'weekly', difficulty: 'hard' }],
    });
    expect(itemSources(ctx, 'sitrus-berry', NOW).some((s) => s.kind === 'farm')).toBe(true);
  });
});
