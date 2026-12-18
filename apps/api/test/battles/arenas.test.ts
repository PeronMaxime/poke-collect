import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { seedContent } from '@poke/content/seed';
import { getSpecies } from '@poke/data';
import { users } from '@poke/db';
import { simulateDungeon } from '@poke/game-core';
import type { PokemonInstance } from '@poke/game-core';
import type {
  ArenaBattleDto,
  ArenaJournalResponse,
  ArenaListResponse,
  ArenasResponse,
  ClaimArenaBattleResponse,
  LeaderboardResponse,
  MyArenaDto,
  PokemonDto,
} from '@poke/shared';
import { insertPokemon } from '../../src/game/store';
import { testApi } from '../support/api';

// Onglet ouvert d'emblée : le contenu de test le débloque avec Unys.
const { arenas: _locked, ...tabUnlocks } = seedContent.balance.tabUnlocks ?? {};
const api = testApi({
  start: '2026-12-17T10:00:00Z',
  content: { ...seedContent, balance: { ...seedContent.balance, tabUnlocks } },
});
const { handle, newPlayer } = api;

async function give(userId: string, speciesId: number, level: number) {
  const iv = 31;
  const ivs = {
    hp: iv,
    attack: iv,
    defense: iv,
    'special-attack': iv,
    'special-defense': iv,
    speed: iv,
  };
  const instance: PokemonInstance = {
    speciesId,
    level,
    xp: 0,
    ivs,
    nature: 'hardy',
    ability: 'none',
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

/** Attaque par défaut (premier type, physique) pour chaque Pokémon. */
const moves = (team: readonly { speciesId: number }[]) =>
  team.map((p) => ({ type: getSpecies(p.speciesId)!.types[0]!, category: 'physical' }));

/** Corps de l'enregistrement d'une arène. */
const arenaBody = (team: readonly { id: string; speciesId: number }[], open = true) => ({
  team: team.map((p) => p.id),
  moves: moves(team),
  open,
});

/** Avance l'horloge jusqu'à la fin du combat. */
function finish(battle: ArenaBattleDto) {
  const { state } = simulateDungeon(
    battle.setup,
    battle.commands,
    battle.fledAtMs,
    battle.setup.timeLimitMs,
  );
  api.clock = new Date(
    Date.parse(battle.startedAt) + (state.endedAtMs ?? battle.setup.timeLimitMs),
  );
}

type Player = Awaited<ReturnType<typeof newPlayer>>;

describe('arènes des joueurs', () => {
  let champion: Player;
  let challenger: Player;
  let arenaId: string;
  let guards: { id: string; speciesId: number }[];

  beforeAll(async () => {
    champion = await newPlayer('champion@example.com', 'Champion');
    challenger = await newPlayer('challenger@example.com', 'Challenger');
    guards = [await give(champion.userId, 6, 40), await give(champion.userId, 9, 40)];
  });

  it('refuse d’ouvrir une arène vide', async () => {
    const res = await champion.call('PUT', '/api/arenas/mine', { team: [], moves: [], open: true });
    expect(res).toMatchObject({ status: 400, body: { error: 'TEAM_INVALID' } });
  });

  it('enregistre l’équipe et réserve ses Pokémon', async () => {
    const res = await champion.call<MyArenaDto>('PUT', '/api/arenas/mine', arenaBody(guards));
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toMatchObject({ team: guards.map((g) => g.id), open: true, wins: 0 });
    arenaId = res.body.id;
    const box = await champion.call<PokemonDto[]>('GET', '/api/pokemon');
    const guard = box.body.find((p) => p.id === guards[0]!.id);
    expect(guard?.activity).toBe('arena');
    // Réenregistrer l'arène avec les mêmes Pokémon reste permis.
    const again = await champion.call('PUT', '/api/arenas/mine', arenaBody(guards));
    expect(again.status).toBe(200);
  });

  it('liste l’arène aux autres (ses profils compris), sans son équipe, et pas à son champion', async () => {
    // Le challenger est un profil secondaire (bêta) du compte du champion : il peut le défier.
    await handle.db
      .update(users)
      .set({ parentUserId: champion.userId })
      .where(eq(users.id, challenger.userId));
    const list = await challenger.call<ArenaListResponse>('GET', '/api/arenas/list');
    expect(list.body.arenas).toHaveLength(1);
    const [entry] = list.body.arenas;
    expect(entry).toMatchObject({ id: arenaId, championName: 'Champion', championRenown: 1000 });
    expect(entry).not.toHaveProperty('team');
    expect(entry!.stakes).toEqual({ win: { renown: 10, battlePoints: 20 }, loss: { renown: 10 } });
    const own = await champion.call<ArenaListResponse>('GET', '/api/arenas/list');
    expect(own.body.arenas).toEqual([]);
    const self = await champion.call('POST', `/api/arenas/${arenaId}/battles`, {
      team: [champion.starter.id],
      moves: moves([champion.starter]),
    });
    expect(self).toMatchObject({ status: 409, body: { error: 'ARENA_OWN' } });
  });

  it('une défaite du challenger fait monter la renommée du champion', async () => {
    const res = await challenger.call<ArenaBattleDto>('POST', `/api/arenas/${arenaId}/battles`, {
      team: [challenger.starter.id],
      moves: moves([challenger.starter]),
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body.championName).toBe('Champion');
    expect(res.body.setup.enemies.map((e) => e.speciesId)).toEqual([6, 9]);
    finish(res.body);
    const claim = await challenger.call<ClaimArenaBattleResponse>(
      'POST',
      `/api/arenas/battles/${res.body.id}/claim`,
    );
    expect(claim.status, JSON.stringify(claim.body)).toBe(200);
    expect(claim.body.battle.outcome).not.toBe('win');
    expect(claim.body.battle.result).toMatchObject({ renownDelta: -10, battlePoints: 0 });
    expect(claim.body.ratings).toMatchObject({ trainerRenown: 990, battlePoints: 0 });
    const mine = await champion.call<ArenasResponse>('GET', '/api/arenas');
    expect(mine.body.ratings.championRenown).toBe(1010);
    expect(mine.body.arena).toMatchObject({ wins: 1, losses: 0, unseenDefenses: 1 });
  });

  it('ne laisse pas redéfier la même arène le jour même', async () => {
    api.clock = new Date(api.clock.getTime() + 3_600_000);
    const res = await challenger.call('POST', `/api/arenas/${arenaId}/battles`, {
      team: [challenger.starter.id],
      moves: moves([challenger.starter]),
    });
    expect(res).toMatchObject({ status: 409, body: { error: 'ARENA_RESTED' } });
  });

  it('une victoire rapporte renommée et Points Combat', async () => {
    api.clock = new Date(api.clock.getTime() + 24 * 3_600_000);
    const strong = await give(challenger.userId, 150, 100);
    const res = await challenger.call<ArenaBattleDto>('POST', `/api/arenas/${arenaId}/battles`, {
      team: [strong.id],
      moves: moves([strong]),
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    finish(res.body);
    const claim = await challenger.call<ClaimArenaBattleResponse>(
      'POST',
      `/api/arenas/battles/${res.body.id}/claim`,
    );
    expect(claim.body.battle.outcome).toBe('win');
    // 990 contre 1010 : un peu plus de la moitié de K (20) et de 2 × 20 PC.
    expect(claim.body.battle.result).toMatchObject({ renownDelta: 11, battlePoints: 21 });
    expect(claim.body.ratings).toMatchObject({ trainerRenown: 1001, battlePoints: 21 });
  });

  it('tient le journal des défenses du champion', async () => {
    const journal = await champion.call<ArenaJournalResponse>('GET', '/api/arenas/journal');
    expect(journal.body.defenses.map((d) => [d.challengerName, d.outcome, d.renownDelta])).toEqual([
      ['Challenger', 'loss', -11],
      ['Challenger', 'win', 10],
    ]);
    // Détail de la défense perdue : l'équipe du challenger et toute l'arène vaincue.
    const [lost] = journal.body.defenses;
    expect(lost!.challengerTeam).toEqual([
      { speciesId: 150, formId: null, level: 100, isShiny: false, knockedOut: false },
    ]);
    expect(lost!.championTeam.map((f) => [f.speciesId, f.knockedOut])).toEqual([
      [6, true],
      [9, true],
    ]);
    expect((await champion.call('POST', '/api/arenas/journal/seen')).status).toBe(204);
    const mine = await champion.call<ArenasResponse>('GET', '/api/arenas');
    expect(mine.body.arena?.unseenDefenses).toBe(0);
  });

  it('classe les renommées des joueurs qui ont combattu', async () => {
    const board = await challenger.call<LeaderboardResponse>(
      'GET',
      '/api/leaderboard/trainerRenown',
    );
    expect(board.body.entries.map((e) => [e.trainerName, e.value])).toEqual([['Challenger', 1001]]);
    const champions = await challenger.call<LeaderboardResponse>(
      'GET',
      '/api/leaderboard/championRenown',
    );
    expect(champions.body.entries.map((e) => [e.trainerName, e.value])).toEqual([
      ['Champion', 999],
    ]);
  });

  it('vider l’équipe libère les Pokémon et ferme l’arène', async () => {
    const res = await champion.call<MyArenaDto>('PUT', '/api/arenas/mine', arenaBody([], false));
    expect(res).toMatchObject({ status: 200, body: { team: [], open: false } });
    const box = await champion.call<PokemonDto[]>('GET', '/api/pokemon');
    expect(box.body.find((p) => p.id === guards[0]!.id)?.activity).toBeNull();
    const list = await challenger.call<ArenaListResponse>('GET', '/api/arenas/list');
    expect(list.body.arenas).toEqual([]);
  });
});
