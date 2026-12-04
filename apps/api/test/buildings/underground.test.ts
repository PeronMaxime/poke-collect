import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { seedContent } from '@poke/content/seed';
import { pokemon, trainerProgress, undergroundDigs } from '@poke/db';
import { NO_ABILITY, resolveDig } from '@poke/game-core';
import type { PokemonInstance } from '@poke/game-core';
import type {
  ClaimDigsResponse,
  InventoryEntryDto,
  PokemonDto,
  RecallDigResponse,
  UndergroundDigDto,
  UndergroundResponse,
} from '@poke/shared';
import { insertPokemon } from '../../src/game/store';
import { testApi } from '../support/api';

// Onglet ouvert d'office ; Piège Sable (cadence +50 %), Ruée Sable (descente +50 %) et Roc Solide
// (fouille gardée au rappel) ont leur effet de fouille. Les Strates Originelles s'ouvrent ici en
// battant Basile (la quête entière, calculée depuis ses étapes, serait longue à remplir).
const STRATES = 'strates-originelles';
/** Zones ouvertes sans aucune quête : deux par palier, dans l'ordre des paliers. */
const OPEN_TIERS = [
  'galeries',
  'grotte-cristalline',
  'profondeurs',
  'cavernes-oubliees',
  'coeur',
  'faille-magmatique',
];
const BASILE = 'quete-plaques-basile';
const underground = seedContent.balance.underground;
const api = testApi({
  start: '2026-11-24T10:00:00Z',
  content: {
    ...seedContent,
    balance: {
      ...seedContent.balance,
      tabUnlocks: {},
      underground: {
        ...underground,
        tiers: underground.tiers.map((t) =>
          t.id === STRATES ? { ...t, unlock: { type: 'trainerDefeated', trainerId: BASILE } } : t,
        ),
      },
    },
    abilities: [
      ...seedContent.abilities,
      {
        id: 'arena-trap',
        description: '',
        effects: [{ type: 'modifier', param: 'digRate', value: 50, scope: 'self', conditions: [] }],
      },
      {
        id: 'sand-rush',
        description: '',
        effects: [
          { type: 'modifier', param: 'digDescent', value: 50, scope: 'team', conditions: [] },
        ],
      },
      { id: 'solid-rock', description: '', effects: [{ type: 'keepDigOnRecall', conditions: [] }] },
    ],
  },
});
const { handle, advance, newPlayer } = api;

/** Donne au joueur un Pokémon de l'espèce, niveau 20 (sans talent, sauf `ability`). */
async function give(userId: string, speciesId: number, ability = NO_ABILITY) {
  const instance: PokemonInstance = {
    speciesId,
    level: 20,
    xp: 0,
    ivs: {
      hp: 10,
      attack: 10,
      defense: 10,
      'special-attack': 10,
      'special-defense': 10,
      speed: 10,
    },
    nature: 'hardy',
    ability: NO_ABILITY,
    isShiny: false,
    gender: 'male',
    happiness: 70,
  };
  const [row] = await insertPokemon(handle.db, userId, [instance], {
    origin: 'capture',
    originRegion: 'kanto',
    at: api.clock,
  });
  // Les Pokémon obtenus arrivent sans talent : celui voulu est posé ensuite.
  if (ability === NO_ABILITY) return row!;
  const [withAbility] = await handle.db
    .update(pokemon)
    .set({ ability })
    .where(eq(pokemon.id, row!.id))
    .returning();
  return withAbility!;
}

describe('souterrains', () => {
  let call: Awaited<ReturnType<typeof newPlayer>>['call'];
  let userId: string;
  let starter: PokemonDto;
  let diggers: string[];

  beforeAll(async () => {
    ({ call, userId, starter } = await newPlayer('souterrains@test.fr', 'Mineur'));
    // Taupiqueur ×2, Sabelette, Rhinocorne : quatre Pokémon Sol.
    diggers = [];
    for (const speciesId of [50, 50, 27, 111]) diggers.push((await give(userId, speciesId)).id);
  });

  const dig = (pokemonIds: string[], minutes = 60, route?: string[]) =>
    call<UndergroundDigDto>('POST', '/api/underground', { pokemonIds, minutes, route });
  const state = async () => (await call<UndergroundResponse>('GET', '/api/underground')).body;
  const quantities = async () =>
    new Map(
      (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.map((i) => [
        i.itemId,
        i.quantity,
      ]),
    );

  it('donne la galerie libre et les paliers ouverts', async () => {
    expect(await state()).toMatchObject({
      openTierIds: OPEN_TIERS,
      dig: null,
    });
  });

  it('refuse un Pokémon sans le type Sol, une durée ou une équipe hors des règles', async () => {
    expect((await dig([starter.id])).body).toMatchObject({ error: 'NOT_A_DIGGER' });
    expect((await dig([diggers[0]!], 30)).body).toMatchObject({ error: 'INVALID_DURATION' });
    expect((await dig([diggers[0]!], 1441)).body).toMatchObject({ error: 'INVALID_DURATION' });
    expect((await dig(diggers)).body).toMatchObject({ error: 'DIG_TEAM_SIZE', max: 3 });
    expect((await dig([diggers[0]!, diggers[0]!])).body).toMatchObject({
      error: 'DIG_TEAM_SIZE',
    });
  });

  it('occupe les Pokémon et la galerie, puis les rend sans rien au rappel', async () => {
    const started = await dig(diggers.slice(0, 2), 120);
    expect(started.status).toBe(201);
    // Sans choix, le parcours enregistré est celui des zones par défaut.
    expect(started.body).toMatchObject({
      minutes: 120,
      route: ['galeries', 'profondeurs', 'coeur'],
    });
    expect((await state()).dig).toMatchObject({ id: started.body.id, minutes: 120 });
    expect((await dig([diggers[2]!])).body).toMatchObject({ error: 'GALLERY_BUSY' });
    const pc = (await call<PokemonDto[]>('GET', '/api/pokemon')).body;
    expect(pc.find((p) => p.id === diggers[0])?.activity).toBe('underground');
    // Occupés : ni expédition, ni seconde fouille.
    const expedition = await call('POST', '/api/expeditions', {
      zoneId: 'route-1',
      team: [diggers[0]!],
      balls: { new: 'poke-ball', shiny: 'poke-ball', caught: 'poke-ball' },
      berryItemId: null,
    });
    expect(expedition.body).toMatchObject({ error: 'POKEMON_BUSY' });

    const before = await quantities();
    advance(90);
    expect((await call('POST', '/api/underground/claim')).body).toMatchObject({
      error: 'NO_DIG_READY',
    });
    const recalled = await call<RecallDigResponse>('DELETE', `/api/underground/${started.body.id}`);
    expect(recalled.status).toBe(200);
    expect(recalled.body.loot).toEqual([]);
    expect(await quantities()).toEqual(before);
    expect((await state()).dig).toBeNull();
    const again = (await call<PokemonDto[]>('GET', '/api/pokemon')).body;
    expect(again.find((p) => p.id === diggers[0])?.activity).toBeNull();
  });

  it('rapporte le butin des zones traversées à la réclamation, une seule fois', async () => {
    const started = await dig(diggers.slice(0, 3), 1440);
    expect(started.status).toBe(201);
    advance(1440);
    // Terminée : elle ne se rappelle plus, elle se réclame.
    expect((await call('DELETE', `/api/underground/${started.body.id}`)).body).toMatchObject({
      error: 'ALREADY_FINISHED',
    });
    const before = await quantities();
    const claim = await call<ClaimDigsResponse>('POST', '/api/underground/claim');
    expect(claim.status).toBe(200);
    expect(claim.body.digs).toBe(1);
    // 72 coups de pioche : de quoi trouver plusieurs objets.
    expect(claim.body.loot.length).toBeGreaterThan(0);
    const after = await quantities();
    for (const { itemId, quantity } of claim.body.loot) {
      expect(after.get(itemId)).toBe((before.get(itemId) ?? 0) + quantity);
    }
    expect((await call('POST', '/api/underground/claim')).body).toMatchObject({
      error: 'NO_DIG_READY',
    });
    expect((await state()).dig).toBeNull();
  });

  it('refuse un Pokémon K.O.', async () => {
    await handle.db.update(pokemon).set({ knockedOut: true }).where(eq(pokemon.id, diggers[3]!));
    expect((await dig([diggers[3]!])).body).toMatchObject({ error: 'POKEMON_KO' });
  });

  it('fige les bonus des talents au départ, et garde la fouille rappelée avec Roc Solide', async () => {
    const trap = (await give(userId, 50, 'arena-trap')).id;
    const rush = (await give(userId, 27, 'sand-rush')).id;
    const rock = (await give(userId, 111, 'solid-rock')).id;
    const started = await dig([trap, rush, rock], 1440);
    expect(started.status).toBe(201);
    expect(started.body.bonuses).toEqual({ rates: [50, 0, 0], descent: 50, keepOnRecall: true });
    expect((await state()).dig?.bonuses).toEqual(started.body.bonuses);

    const before = await quantities();
    advance(700.5);
    const recalled = await call<RecallDigResponse>('DELETE', `/api/underground/${started.body.id}`);
    expect(recalled.status).toBe(200);
    // Résolue sur les 700 minutes entières écoulées, avec les bonus figés.
    const [row] = await handle.db
      .select()
      .from(undergroundDigs)
      .where(eq(undergroundDigs.id, started.body.id));
    const ctx = await api.content.version(row!.contentVersionId);
    const expected = resolveDig(ctx, {
      seed: row!.seed,
      minutes: 700,
      bonuses: row!.bonuses!,
      tierIds: row!.tierIds,
    });
    expect(recalled.body.loot).toEqual(expected);
    expect(row!.loot).toEqual(expected);
    expect(row!.claimedAt).not.toBeNull();
    const after = await quantities();
    for (const { itemId, quantity } of expected) {
      expect(after.get(itemId)).toBe((before.get(itemId) ?? 0) + quantity);
    }
    expect((await state()).dig).toBeNull();
    const pc = (await call<PokemonDto[]>('GET', '/api/pokemon')).body;
    expect(pc.find((p) => p.id === rock)?.activity).toBeNull();
  });

  it('refuse une zone fermée, puis creuse par les Strates Originelles une fois ouvertes', async () => {
    const team = diggers.slice(0, 3);
    expect((await dig(team, 1440, [STRATES])).body).toMatchObject({
      error: 'INVALID_DIG_ROUTE',
    });
    // Deux zones du même palier, ou une zone inconnue : refusé.
    expect((await dig(team, 1440, ['coeur', 'galeries', 'coeur'])).body).toMatchObject({
      error: 'INVALID_DIG_ROUTE',
    });
    expect((await dig(team, 1440, ['inconnue'])).body).toMatchObject({
      error: 'INVALID_DIG_ROUTE',
    });
    await handle.db.insert(trainerProgress).values({ ownerId: userId, trainerId: BASILE, wins: 1 });
    expect((await state()).openTierIds).toEqual([...OPEN_TIERS, STRATES]);

    const started = await dig(team, 1440, [STRATES]);
    expect(started.status).toBe(201);
    const route = ['galeries', 'profondeurs', STRATES];
    expect(started.body.route).toEqual(route);
    expect((await state()).dig?.route).toEqual(route);
    advance(1440);
    const claim = await call<ClaimDigsResponse>('POST', '/api/underground/claim');
    expect(claim.status).toBe(200);
    const [row] = await handle.db
      .select()
      .from(undergroundDigs)
      .where(eq(undergroundDigs.id, started.body.id));
    const ctx = await api.content.version(row!.contentVersionId);
    const expected = resolveDig(ctx, {
      seed: row!.seed,
      minutes: 1440,
      bonuses: row!.bonuses!,
      tierIds: row!.tierIds,
      route: row!.route,
    });
    expect(claim.body.loot).toEqual(expected);
    // Rien du Cœur de la Terre qui ne soit pas aussi plus haut.
    const shallower = new Set(
      ['butin-souterrains-galeries', 'butin-souterrains-profondeurs'].flatMap((id) =>
        ctx.lootTable(id)!.entries.map((e) => e.itemId),
      ),
    );
    const coreOnly = ctx
      .lootTable('butin-souterrains-coeur')!
      .entries.map((e) => e.itemId)
      .filter((id) => !shallower.has(id));
    expect(claim.body.loot.filter((s) => coreOnly.includes(s.itemId))).toEqual([]);
  });
});
