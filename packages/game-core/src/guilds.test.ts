import { describe, expect, it } from 'vitest';
import { tabUnlock } from '@poke/content';
import { seedContent } from '@poke/content/seed';
import { createGameContext } from './context';
import {
  chestCandidates,
  drawGuildQuests,
  guildActiveSince,
  guildDay,
  guildDrawMembers,
  guildMessagesPurgeBefore,
  guildMessageWaitSeconds,
  guildObjectiveAmount,
  guildQuestsToUnlock,
  guildQuestTarget,
  guildWeek,
  isGuildQuestAvailable,
  openGuildChests,
} from './guilds';
import type { GuildDrawMembers } from './guilds';
import type { PlayerProgress } from './progress';

const ctx = createGameContext({ versionId: 1, ...seedContent });
const beginner: PlayerProgress = {
  caughtSpeciesIds: new Set(),
  defeatedTrainerIds: new Set(),
  eggsHatched: 0,
};
/**
 * Guilde de `count` membres, dont `active` actifs (tous par défaut) ; `unlocked` : membres actifs
 * qui remplissent chaque condition.
 */
const members = (
  count: number,
  unlocked: GuildDrawMembers['unlocked'] = {},
  active = count,
): GuildDrawMembers => ({ count, active, unlocked });

describe('semaine de guilde', () => {
  it('commence le lundi à minuit, heure de Paris (hiver)', () => {
    // Dimanche 1er novembre 2026, 23 h 59 à Paris (UTC+1).
    expect(guildWeek(new Date('2026-11-01T22:59:00Z'))).toEqual({
      id: '2026-10-26',
      startsAt: new Date('2026-10-25T23:00:00Z'), // l'heure d'hiver commence le dimanche 25
      endsAt: new Date('2026-11-01T23:00:00Z'),
    });
    // Lundi 2 novembre, minuit à Paris : nouvelle semaine.
    expect(guildWeek(new Date('2026-11-01T23:00:00Z')).id).toBe('2026-11-02');
  });

  it('suit l’heure d’été', () => {
    const week = guildWeek(new Date('2026-07-15T12:00:00Z')); // mercredi
    expect(week.id).toBe('2026-07-13');
    expect(week.startsAt).toEqual(new Date('2026-07-12T22:00:00Z'));
    expect(week.endsAt).toEqual(new Date('2026-07-19T22:00:00Z'));
  });

  it('change de jour à minuit, heure de Paris', () => {
    expect(guildDay(new Date('2026-10-26T22:59:00Z'))).toEqual({
      id: '2026-10-26',
      startsAt: new Date('2026-10-25T23:00:00Z'),
      endsAt: new Date('2026-10-26T23:00:00Z'),
    });
    expect(guildDay(new Date('2026-10-26T23:00:00Z')).id).toBe('2026-10-27');
    // Jour du passage à l'heure d'hiver : 25 heures.
    const day = guildDay(new Date('2026-10-25T12:00:00Z'));
    expect(day.endsAt.getTime() - day.startsAt.getTime()).toBe(25 * 3_600_000);
  });
});

describe('quêtes de guilde', () => {
  it('tire deux quêtes faciles et une difficile, toujours les mêmes pour une guilde et une période', () => {
    const draws = drawGuildQuests(ctx, 'guilde-a', 'weekly', '2026-10-26', members(4));
    expect(draws.map((d) => d.difficulty)).toEqual(['easy', 'easy', 'hard']);
    expect(draws.map((d) => d.rarity)).toEqual(['silver', 'silver', 'gold']);
    expect(new Set(draws.map((d) => d.questId)).size).toBe(3);
    expect(draws.map((d) => d.slot)).toEqual([0, 1, 2]);
    expect(drawGuildQuests(ctx, 'guilde-a', 'weekly', '2026-10-26', members(4))).toEqual(draws);
    const daily = drawGuildQuests(ctx, 'guilde-a', 'daily', '2026-10-26', members(4));
    expect(daily.map((d) => d.rarity)).toEqual(['bronze', 'bronze', 'silver']);
    expect(daily.every((d) => d.period === 'daily')).toBe(true);
    const other = Array.from({ length: 10 }, (_, i) =>
      drawGuildQuests(ctx, `guilde-${i}`, 'weekly', '2026-10-26', members(4))
        .map((d) => d.questId)
        .join(),
    );
    expect(new Set(other).size).toBeGreaterThan(1);
  });

  it('attend que plusieurs membres actifs remplissent la condition d’une quête de donjons', () => {
    const dungeons = ctx.guildQuests.find((q) => q.objective.type === 'dungeonsWon')!;
    expect(dungeons.unlock).toEqual(tabUnlock(ctx.content.balance, 'dungeons'));
    expect(ctx.balance.guilds.questUnlockedMembers).toBe(2);
    expect(isGuildQuestAvailable(ctx, dungeons, members(5))).toBe(false);
    expect(isGuildQuestAvailable(ctx, dungeons, members(5, { [dungeons.id]: 1 }))).toBe(false);
    expect(isGuildQuestAvailable(ctx, dungeons, members(5, { [dungeons.id]: 2 }))).toBe(true);
    // Une guilde d'un seul membre n'attend que lui.
    expect(isGuildQuestAvailable(ctx, dungeons, members(1, { [dungeons.id]: 1 }))).toBe(true);
    // Les inactifs ne comptent pas : un seul membre actif sur deux suffit, s'il a les Donjons.
    expect(isGuildQuestAvailable(ctx, dungeons, members(2, { [dungeons.id]: 1 }, 1))).toBe(true);
    expect(isGuildQuestAvailable(ctx, dungeons, members(2, {}, 1))).toBe(false);
    expect(isGuildQuestAvailable(ctx, dungeons, members(2, {}, 0))).toBe(false);
    // Les quêtes sans condition n'attendent personne.
    const battles = ctx.guildQuests.find((q) => q.objective.type === 'battlesWon')!;
    expect(battles.unlock).toEqual({ type: 'always' });
    expect(isGuildQuestAvailable(ctx, battles, members(5))).toBe(true);

    const drawn = (m: GuildDrawMembers) =>
      Array.from({ length: 40 }, (_, i) =>
        drawGuildQuests(ctx, `guilde-${i}`, 'weekly', '2026-10-26', m).map((d) => d.questId),
      ).flat();
    expect(drawn(members(5, { [dungeons.id]: 1 }))).not.toContain(dungeons.id);
    expect(drawn(members(5, { [dungeons.id]: 2 }))).toContain(dungeons.id);
  });

  it('compte les membres actifs qui remplissent la condition de chaque quête à débloquer', () => {
    expect(guildQuestsToUnlock(ctx).map((q) => q.id)).toEqual(['eclosions', 'donjons']);
    const kalosChampion: PlayerProgress = {
      ...beginner,
      defeatedTrainerIds: new Set(
        ctx.trainers.filter((t) => t.badge && t.regionId === 'kalos').map((t) => t.id),
      ),
    };
    expect(guildDrawMembers(ctx, 5, [beginner, kalosChampion, beginner])).toEqual({
      count: 5,
      active: 3,
      unlocked: { eclosions: 0, donjons: 1 }, // les badges de Kalos seuls n'ouvrent pas la Pension
    });
  });

  it('compte comme actif un membre venu ces 7 derniers jours', () => {
    expect(ctx.balance.guilds.questActiveDays).toBe(7);
    expect(guildActiveSince(ctx, new Date('2026-11-30T12:00:00Z'))).toEqual(
      new Date('2026-11-23T12:00:00Z'),
    );
  });

  it('adapte l’objectif de la période au nombre de membres', () => {
    const goal = { countPerMember: 100, minCount: 200 };
    expect(guildQuestTarget(goal, 0)).toBe(200);
    expect(guildQuestTarget(goal, 1)).toBe(200);
    expect(guildQuestTarget(goal, 10)).toBe(1000);
  });

  it('ne tire une quête que pour les périodes où elle a un objectif', () => {
    const weeklyOnly = createGameContext({
      versionId: 1,
      ...seedContent,
      guildQuests: seedContent.guildQuests.map((q) => ({ ...q, daily: null })),
    });
    expect(drawGuildQuests(weeklyOnly, 'guilde-a', 'daily', '2026-10-26', members(4))).toEqual([]);
    expect(
      drawGuildQuests(weeklyOnly, 'guilde-a', 'weekly', '2026-10-26', members(4)),
    ).toHaveLength(3);
  });

  it('compte les actions selon l’objectif', () => {
    const caught = [{ speciesId: 7 }, { speciesId: 1 }, { speciesId: 8 }]; // Eau, Plante, Eau
    expect(guildObjectiveAmount(ctx, { type: 'catchPokemon', pokemonType: null }, { caught })).toBe(
      3,
    );
    expect(
      guildObjectiveAmount(ctx, { type: 'catchPokemon', pokemonType: 'water' }, { caught }),
    ).toBe(2);
    expect(guildObjectiveAmount(ctx, { type: 'battlesWon' }, { caught })).toBe(0);
    expect(guildObjectiveAmount(ctx, { type: 'moneyEarned' }, { money: 1234.5 })).toBe(1234);
  });
});

describe('coffres de guilde', () => {
  it('ne propose que les lots débloqués', () => {
    const lots = chestCandidates(ctx, 'gold', beginner).map((e) => e.itemId);
    expect(lots).toContain('rare-candy');
    expect(lots).not.toContain('master-ball');
    const champion: PlayerProgress = {
      ...beginner,
      defeatedTrainerIds: new Set(ctx.trainers.filter((t) => t.badge).map((t) => t.id)),
    };
    expect(chestCandidates(ctx, 'gold', champion).map((e) => e.itemId)).toContain('master-ball');
  });

  it('tire autant de lots que l’équilibrage le prévoit', () => {
    const loot = openGuildChests(ctx, 'bronze', beginner, 3, 42);
    const lots = loot.reduce((n, s) => {
      const entry = ctx.chestEntries.find((e) => e.rarity === 'bronze' && e.itemId === s.itemId)!;
      return n + s.quantity / entry.lotSize;
    }, 0);
    expect(lots).toBe(3 * ctx.balance.guilds.chestRolls.bronze);
    expect(openGuildChests(ctx, 'bronze', beginner, 3, 42)).toEqual(loot);
  });
});

describe('débit de la discussion de guilde', () => {
  const chat = { minIntervalSeconds: 3, windowMinutes: 10, maxPerWindow: 20, retentionDays: 90 };
  const now = new Date('2026-11-24T12:00:00Z');
  const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

  it('laisse écrire sans message récent', () => {
    expect(guildMessageWaitSeconds(chat, [], now)).toBe(0);
    expect(guildMessageWaitSeconds(chat, [ago(3)], now)).toBe(0);
  });

  it('impose le délai minimal depuis le dernier message, arrondi à la seconde supérieure', () => {
    expect(guildMessageWaitSeconds(chat, [ago(60), ago(1)], now)).toBe(2);
    expect(guildMessageWaitSeconds(chat, [ago(2.5)], now)).toBe(1);
  });

  it('bloque au-delà du nombre de messages de la fenêtre, jusqu’à la sortie du plus ancien compté', () => {
    // 20 messages, un toutes les 20 s : le plus ancien a 400 s, il sort de la fenêtre dans 200 s.
    const twenty = Array.from({ length: 20 }, (_, i) => ago(20 + i * 20));
    expect(guildMessageWaitSeconds(chat, twenty, now)).toBe(200);
    expect(guildMessageWaitSeconds(chat, twenty.slice(1), now)).toBe(0);
  });

  it('ne compte pas les messages sortis de la fenêtre', () => {
    const old = Array.from({ length: 30 }, (_, i) => ago(600 + i));
    expect(guildMessageWaitSeconds(chat, old, now)).toBe(0);
  });

  it('purge les messages de plus de 90 jours', () => {
    expect(guildMessagesPurgeBefore(chat, now)).toEqual(new Date('2026-08-26T12:00:00Z'));
  });
});
