import { describe, expect, it } from 'vitest';
import type { Quest, QuestCondition } from '@poke/content';
import type { QuestProgressDto } from '@poke/shared';
import { questZones } from './questZones';

const quest = (id: string, ...conditions: QuestCondition[]) =>
  ({ id, name: id, steps: conditions.map((condition) => ({ name: '', condition })) }) as Quest;

const state = (questId: string, step: number, status: QuestProgressDto['status'] = 'active') =>
  ({ questId, step, status }) as QuestProgressDto;

const expedition = (zoneId: string) => ({ type: 'expedition', zoneId }) as QuestCondition;

describe('questZones', () => {
  const quests = new Map([
    ['a', quest('a', expedition('route-1'), expedition('centrale'))],
    ['b', quest('b', { type: 'questItem', zoneId: 'centrale' } as QuestCondition)],
    ['c', quest('c', expedition('route-1'))],
    ['d', quest('d', { type: 'catchPokemon', zoneId: null } as QuestCondition)],
  ]);
  const byId = (id: string) => quests.get(id);

  it('relie chaque zone aux quêtes dont l’étape en cours y mène', () => {
    const zones = questZones([state('a', 1), state('b', 0)], byId);
    expect([...zones.keys()]).toEqual(['centrale']);
    expect(zones.get('centrale')!.map((q) => q.id)).toEqual(['a', 'b']);
  });

  it('ignore les quêtes terminées et les étapes sans zone', () => {
    const zones = questZones(
      [state('c', 0, 'completed'), state('a', 2), state('d', 0), state('x', 0)],
      byId,
    );
    expect(zones.size).toBe(0);
  });
});
