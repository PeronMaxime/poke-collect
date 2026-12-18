import { describe, expect, it } from 'vitest';
import { DEFAULT_ARENA_SETTINGS } from '@poke/content';
import {
  applyRenown,
  arenaChallengeStatus,
  arenaStakes,
  buildArenaSetup,
  checkArenaTeam,
  renownWinChance,
  resolveArenaBattle,
} from './arena';
import { member, testContext } from './test-helpers';

const ctx = testContext();
const settings = DEFAULT_ARENA_SETTINGS;

describe('renommées', () => {
  it('donne une chance sur deux à renommée égale, et plus au mieux classé', () => {
    expect(renownWinChance(1000, 1000)).toBe(0.5);
    expect(renownWinChance(1400, 1000)).toBeCloseTo(10 / 11);
    expect(renownWinChance(1000, 1400)).toBeCloseTo(1 / 11);
  });

  it('partage K entre gain et perte à renommée égale', () => {
    expect(arenaStakes(settings, 1000, 1000)).toEqual({
      win: { renown: 10, battlePoints: 20 },
      loss: { renown: 10 },
    });
  });

  it('paie davantage la victoire contre une arène plus renommée', () => {
    const strong = arenaStakes(settings, 1000, 1400);
    const weak = arenaStakes(settings, 1400, 1000);
    expect(strong.win.renown).toBeGreaterThan(weak.win.renown);
    expect(strong.win.battlePoints).toBe(36);
    expect(weak.win.battlePoints).toBe(4);
    // Le favori perd beaucoup en perdant.
    expect(weak.loss.renown).toBe(18);
  });

  it('garde au moins un point de renommée en jeu', () => {
    const stakes = arenaStakes(settings, 5000, 0);
    expect(stakes.win.renown).toBe(1);
    expect(stakes.win.battlePoints).toBe(0);
  });

  it('ne descend jamais sous 0', () => {
    expect(applyRenown(10, -16)).toBe(0);
    expect(applyRenown(10, 5)).toBe(15);
  });
});

describe('disponibilité d’une arène', () => {
  const now = new Date('2026-12-17T12:00:00Z');
  it('est libre sans combat récent', () => {
    expect(arenaChallengeStatus(settings, null, null, now)).toEqual({ state: 'available' });
  });

  it('attend la fin du repos après le dernier combat d’arène', () => {
    const ended = new Date(now.getTime() - 10 * 60_000);
    expect(arenaChallengeStatus(settings, ended, null, now)).toEqual({
      state: 'cooldown',
      until: new Date(ended.getTime() + 30 * 60_000),
    });
  });

  it('ne se défie qu’une fois par jour', () => {
    const last = new Date(now.getTime() - 23 * 3_600_000);
    expect(arenaChallengeStatus(settings, null, last, now).state).toBe('rested');
    const old = new Date(now.getTime() - 25 * 3_600_000);
    expect(arenaChallengeStatus(settings, null, old, now).state).toBe('available');
  });
});

describe('équipe d’arène', () => {
  it('refuse une équipe vide, trop grande ou en double', () => {
    expect(checkArenaTeam(ctx, []).map((e) => e.code)).toEqual(['TEAM_EMPTY']);
    const seven = Array.from({ length: 7 }, (_, i) => member(`p${i}`, 1, 10));
    expect(checkArenaTeam(ctx, seven).map((e) => e.code)).toEqual(['TEAM_TOO_LARGE']);
    const twice = [member('a', 1, 10), member('a', 1, 10)];
    expect(checkArenaTeam(ctx, twice).map((e) => e.code)).toEqual(['DUPLICATE_MEMBER']);
    expect(checkArenaTeam(ctx, [member('a', 1, 10)])).toEqual([]);
  });
});

describe('combat d’arène', () => {
  const champion = [member('c1', 4, 30, { ability: 'blaze' }), member('c2', 7, 30)];
  const challenger = [member('x1', 1, 60), member('x2', 25, 60)];
  const withMoves = <T>(list: T[]) => list.map((m) => ({ ...m, move: null }));

  it('oppose les Pokémon du champion, avec leurs talents, dans son ordre', () => {
    const setup = buildArenaSetup(ctx, withMoves(champion), withMoves(challenger), 7, null);
    expect(setup.enemies.map((e) => e.speciesId)).toEqual([4, 7]);
    expect(setup.enemies[0]!.ability).toBe('blaze');
    expect(setup.timeLimitMs).toBe((60 + 30 * 2) * 1000);
    expect(setup.weather ?? null).toBeNull();
  });

  it('donne de l’XP au challenger sans argent ni butin, et se rejoue à l’identique', () => {
    const setup = buildArenaSetup(ctx, withMoves(champion), withMoves(challenger), 7, null);
    const input = { setup, commands: [], fledAtMs: null, team: challenger };
    const result = resolveArenaBattle(ctx, input);
    expect(result).toEqual(resolveArenaBattle(ctx, input));
    expect(result.outcome).toBe('win');
    expect(result.defeated).toBe(2);
    expect(result.xpPerMember).toBeGreaterThan(0);
    expect(result).not.toHaveProperty('money');
  });

  it('ne donne rien en cas de fuite', () => {
    const setup = buildArenaSetup(ctx, withMoves(champion), withMoves(challenger), 7, null);
    const result = resolveArenaBattle(ctx, { setup, commands: [], fledAtMs: 0, team: challenger });
    expect(result.outcome).toBe('fled');
    expect(result.xpPerMember).toBe(0);
  });
});
