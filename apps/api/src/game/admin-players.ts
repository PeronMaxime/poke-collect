import { and, asc, count, eq, inArray, sql } from 'drizzle-orm';
import {
  playerProfiles,
  pokedex,
  pokemon,
  questProgress,
  sessions,
  speciesCaptures,
  trainerProgress,
  users,
} from '@poke/db';
import type { Db } from '@poke/db';
import { STAT_NAMES } from '@poke/data';
import { createRng, generatePokemon, isRegionUnlocked } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type {
  AdminPlayerDetailResponse,
  AdminPlayerDto,
  AdminSpeciesStatsDto,
  AdminTestItemsInput,
  AdminTestItemsResponse,
  AdminTestPokemonDeleteResponse,
  AdminTestPokemonInput,
  AdminTestPokemonResponse,
  AdminTestQuestsResponse,
  AdminTestTrainersResponse,
} from '@poke/shared';
import { toProfileDto } from './profile';
import { flushSpeciesCounts } from './capture-stats';
import { suspensionOf } from './moderation';
import { GameError } from './errors';
import { playerTransaction } from './tx';
import { newSeed, requireStartedProfile } from './expeditions';
import { trainerCard } from './stats';
import {
  addHeldItems,
  addItems,
  heldItemOf,
  playerProgress,
  pokemonActivities,
  recordPokedex,
} from './store';

/**
 * Lectures et actions de l'administration sur les joueurs : liste, fiche, statistiques par espèce,
 * et aides de test réservées aux comptes de test (administrateurs et leurs profils secondaires : objets, dresseurs, quêtes, Pokémon).
 */

/**
 * Dernière activité connue : présence enregistrée à chaque requête, complétée par la dernière
 * connexion ou prolongation de session (joueurs pas revenus depuis l'ajout du suivi de présence).
 */
const lastSeen = sql<Date | null>`greatest(${users.lastSeenAt}, (
  select max(${sessions.updatedAt}) from ${sessions} where ${sessions.userId} = ${users.id}
))`.mapWith((v: string | Date | null) => (v === null ? null : new Date(v)));

const playerColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  createdAt: users.createdAt,
  lastSeenAt: lastSeen,
  suspendedUntil: users.suspendedUntil,
  suspensionReason: users.suspensionReason,
  trainerName: playerProfiles.trainerName,
  starterSpeciesId: playerProfiles.starterSpeciesId,
};

const playersQuery = (db: Db) =>
  db
    .select(playerColumns)
    .from(users)
    .leftJoin(playerProfiles, eq(playerProfiles.userId, users.id));

type PlayerRow = Awaited<ReturnType<typeof playersQuery>>[number];

function playerDto(row: PlayerRow, now: Date): AdminPlayerDto {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    trainerName: row.trainerName,
    starterSpeciesId: row.starterSpeciesId,
    createdAt: row.createdAt.toISOString(),
    lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
    suspension: suspensionOf(row, now),
  };
}

/** Tous les comptes inscrits (le filtrage et le tri se font dans l'administration). */
export async function listPlayers(db: Db, now: Date): Promise<AdminPlayerDto[]> {
  const rows = await playersQuery(db).orderBy(asc(users.createdAt));
  return rows.map((row) => playerDto(row, now));
}

/** Fiche dresseur d'un joueur, ou null s'il n'existe pas. */
export async function playerDetail(
  db: Db,
  ctx: GameContext,
  userId: string,
  now: Date,
): Promise<AdminPlayerDetailResponse | null> {
  const [row] = await playersQuery(db).where(eq(users.id, userId));
  if (!row) return null;
  const [profile] = await db.select().from(playerProfiles).where(eq(playerProfiles.userId, userId));
  const testAccount = (await isTestAccount(db, userId)) ?? false;
  if (!profile) {
    return {
      player: playerDto(row, now),
      testAccount,
      profile: null,
      card: null,
      speciesCaught: 0,
      shinySpeciesCaught: 0,
      badges: [],
    };
  }

  const [card, progress, [dex]] = await Promise.all([
    trainerCard(db, ctx, userId),
    playerProgress(db, ctx, userId),
    db
      .select({
        caught: count(sql`case when ${pokedex.caught} then 1 end`),
        shiny: count(sql`case when ${pokedex.caughtShiny} then 1 end`),
      })
      .from(pokedex)
      .where(eq(pokedex.ownerId, userId)),
  ]);

  const badges = ctx.regions
    .filter((r) => isRegionUnlocked(ctx, r, progress))
    .map((region) => ({
      regionId: region.id,
      regionName: region.name,
      badges: ctx.trainers
        .filter((t) => t.badge && t.regionId === region.id)
        .map((t) => ({
          trainerId: t.id,
          trainerName: t.name,
          name: t.badge!.name,
          image: t.badge!.image ?? null,
          earned: progress.defeatedTrainerIds.has(t.id),
        })),
    }))
    .filter((r) => r.badges.length > 0);

  return {
    player: playerDto(row, now),
    testAccount,
    profile: toProfileDto(profile),
    card,
    speciesCaught: dex?.caught ?? 0,
    shinySpeciesCaught: dex?.shiny ?? 0,
    badges,
  };
}

/**
 * Pokémon de chaque espèce obtenus depuis le début (espèce d'obtention, transférés compris),
 * possédés actuellement (espèce actuelle), transférés, et joueurs qui l'ont capturée.
 */
export async function speciesStats(db: Db): Promise<AdminSpeciesStatsDto[]> {
  // Compteurs encore en mémoire écrits d'abord : les chiffres sont à jour.
  await flushSpeciesCounts(db);
  const [captured, owned, dex] = await Promise.all([
    db.select().from(speciesCaptures),
    db
      .select({ speciesId: pokemon.speciesId, owned: count() })
      .from(pokemon)
      .groupBy(pokemon.speciesId),
    db
      .select({ speciesId: pokedex.speciesId, trainers: count() })
      .from(pokedex)
      .where(eq(pokedex.caught, true))
      .groupBy(pokedex.speciesId),
  ]);
  const stats = new Map<number, AdminSpeciesStatsDto>();
  const entry = (speciesId: number) =>
    stats.get(speciesId) ??
    stats
      .set(speciesId, {
        speciesId,
        captured: 0,
        capturedShiny: 0,
        owned: 0,
        transferred: 0,
        trainers: 0,
      })
      .get(speciesId)!;
  for (const r of captured) {
    Object.assign(entry(r.speciesId), {
      captured: r.captured,
      capturedShiny: r.shiny,
      transferred: r.transferred,
    });
  }
  for (const r of owned) entry(r.speciesId).owned = r.owned;
  for (const r of dex) entry(r.speciesId).trainers = r.trainers;
  return [...stats.values()].sort((a, b) => a.speciesId - b.speciesId);
}

/**
 * Espèces du lot de test : tout le Pokédex de la région (bébés compris ; légendaires et fabuleux
 * seulement si demandés), plus les lignées de ses donjons qui n'y seraient pas.
 */
function testPokemonSpecies(ctx: GameContext, regionId: string, legendaries: boolean): number[] {
  const region = ctx.region(regionId);
  if (!region) return [];
  const ids = new Set<number>();
  for (const d of ctx.dungeons) {
    if (d.regionId === regionId) for (const id of d.familySpeciesIds) ids.add(id);
  }
  for (const id of region.speciesIds) {
    const s = ctx.species(id);
    if (s && (legendaries || (!s.isLegendary && !s.isMythical))) ids.add(id);
  }
  return [...ids].sort((a, b) => a - b);
}

/**
 * Compte qui peut recevoir les lots de test : un administrateur, ou un profil secondaire (bêta)
 * d'un administrateur (son rôle reste celui d'un joueur). Null si le compte n'existe pas.
 */
async function isTestAccount(db: Db, userId: string): Promise<boolean | null> {
  const [user] = await db
    .select({ role: users.role, parentUserId: users.parentUserId })
    .from(users)
    .where(eq(users.id, userId));
  if (!user) return null;
  if (user.role === 'admin') return true;
  if (!user.parentUserId) return false;
  const [parent] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, user.parentUserId));
  return parent?.role === 'admin';
}

/** Compte de test (`isTestAccount`) : lève `NOT_FOUND` ou `NOT_ADMIN`. */
async function requireTestRole(db: Db, userId: string) {
  const testAccount = (await isTestAccount(db, userId)) ?? false;
  if (testAccount === null) throw new GameError(404, 'NOT_FOUND');
  if (!testAccount) throw new GameError(403, 'NOT_ADMIN');
}

/**
 * Compte de test au profil créé (lots de test) : lève `NOT_FOUND`, `NOT_ADMIN` ou `NO_PROFILE`.
 */
async function requireTestAccount(db: Db, userId: string) {
  await requireTestRole(db, userId);
  await requireStartedProfile(db, userId);
}

/**
 * Donne `quantity` exemplaires de chaque objet du contenu publié à un compte de test.
 * Lève `NOT_FOUND`, `NOT_ADMIN` ou `NO_PROFILE`.
 */
export async function giveTestItems(
  db: Db,
  ctx: GameContext,
  userId: string,
  { quantity }: AdminTestItemsInput,
): Promise<AdminTestItemsResponse> {
  await requireTestAccount(db, userId);
  const stacks = ctx.content.items.map((i) => ({ itemId: i.id, quantity }));
  await addItems(db, userId, stacks);
  return { items: stacks.length, quantity };
}

/**
 * Marque chaque dresseur du contenu publié comme battu une fois (badges, zones et dresseurs
 * suivants débloqués), sans les récompenses de première victoire. Les dresseurs déjà battus ne
 * changent pas. Lève `NOT_FOUND`, `NOT_ADMIN` ou `NO_PROFILE`.
 */
export async function unlockTestTrainers(
  db: Db,
  ctx: GameContext,
  userId: string,
  now: Date,
): Promise<AdminTestTrainersResponse> {
  await requireTestAccount(db, userId);
  const total = ctx.trainers.length;
  if (total === 0) return { defeated: 0, total };
  const rows = await db
    .insert(trainerProgress)
    .values(
      ctx.trainers.map((t) => ({
        ownerId: userId,
        trainerId: t.id,
        wins: 1,
        firstWinAt: now,
        lastWinAt: now,
      })),
    )
    .onConflictDoUpdate({
      target: [trainerProgress.ownerId, trainerProgress.trainerId],
      set: {
        wins: sql`1`,
        firstWinAt: sql`coalesce(${trainerProgress.firstWinAt}, excluded.first_win_at)`,
        lastWinAt: sql`coalesce(${trainerProgress.lastWinAt}, excluded.last_win_at)`,
      },
      setWhere: sql`${trainerProgress.wins} = 0`,
    })
    .returning({ trainerId: trainerProgress.trainerId });
  return { defeated: rows.length, total };
}

/**
 * Termine toutes les quêtes du contenu publié (étapes validées, même verrouillées) : leurs
 * récompenses restent à réclamer depuis la page Quêtes. Les quêtes déjà terminées ne changent
 * pas. Lève `NOT_FOUND`, `NOT_ADMIN` ou `NO_PROFILE`.
 */
export async function completeTestQuests(
  db: Db,
  ctx: GameContext,
  userId: string,
  now: Date,
): Promise<AdminTestQuestsResponse> {
  await requireTestAccount(db, userId);
  let completed = 0;
  await playerTransaction(db, userId, async (tx) => {
    completed = 0; // Transaction rejouée : on recompte.
    for (const quest of ctx.quests) {
      const values = {
        step: quest.steps.length,
        progress: {},
        stepStartedAt: now,
        completedAt: now,
      };
      const rows = await tx
        .insert(questProgress)
        .values({
          ownerId: userId,
          questId: quest.id,
          contentVersionId: ctx.content.versionId,
          ...values,
        })
        .onConflictDoUpdate({
          target: [questProgress.ownerId, questProgress.questId],
          set: values,
          setWhere: sql`${questProgress.completedAt} is null`,
        })
        .returning({ questId: questProgress.questId });
      completed += rows.length;
    }
  });
  return { completed, total: ctx.quests.length };
}

/**
 * Donne un lot de Pokémon de test à un compte de test (origine `admin`) et les inscrit au
 * Pokédex, ce qui rend visibles les donjons de la région. Les statistiques de capture globales
 * ne sont pas touchées. Lève `NOT_FOUND`, `NOT_ADMIN`, `NO_PROFILE` ou `REGION_NOT_FOUND`.
 */
export async function giveTestPokemon(
  db: Db,
  ctx: GameContext,
  userId: string,
  input: AdminTestPokemonInput,
  now: Date,
): Promise<AdminTestPokemonResponse> {
  await requireTestAccount(db, userId);
  if (!ctx.region(input.regionId)) throw new GameError(404, 'REGION_NOT_FOUND');

  const speciesIds = testPokemonSpecies(ctx, input.regionId, input.legendaries);
  const rng = createRng(newSeed());
  // Un Pokémon sur deux en shiny : de quoi voir les deux versions côte à côte.
  const list = speciesIds.map((speciesId, i) => {
    const p = generatePokemon(ctx, rng, speciesId, input.level, { shinyProbability: i % 2 });
    if (!input.perfectIvs) return p;
    const ivs = Object.fromEntries(STAT_NAMES.map((s) => [s, 31])) as typeof p.ivs;
    return { ...p, ivs };
  });
  await playerTransaction(db, userId, async (tx) => {
    await tx.insert(pokemon).values(
      list.map((p) => ({
        ownerId: userId,
        speciesId: p.speciesId,
        formId: p.formId ?? null,
        level: p.level,
        xp: p.xp,
        ivHp: p.ivs.hp,
        ivAtk: p.ivs.attack,
        ivDef: p.ivs.defense,
        ivSpa: p.ivs['special-attack'],
        ivSpd: p.ivs['special-defense'],
        ivSpe: p.ivs.speed,
        nature: p.nature,
        ability: p.ability,
        isShiny: p.isShiny,
        gender: p.gender,
        happiness: p.happiness,
        origin: 'admin' as const,
        originRegion: input.regionId,
        caughtAt: now,
      })),
    );
    await recordPokedex(tx, userId, { seen: speciesIds, caught: list, at: now });
  });
  return { added: list.length, speciesIds };
}

/**
 * Supprime les Pokémon du lot de test (origine `admin`) d'un compte de test, sauf ceux occupés
 * (expédition, combat, donjon, pension). Le Pokédex est laissé tel quel. Lève `NOT_FOUND`,
 * `NOT_ADMIN` ou `LAST_POKEMON` (il ne resterait aucun Pokémon au joueur).
 */
export async function deleteTestPokemon(
  db: Db,
  userId: string,
): Promise<AdminTestPokemonDeleteResponse> {
  await requireTestRole(db, userId);
  return playerTransaction(db, userId, async (tx) => {
    const rows = await tx
      .select({
        id: pokemon.id,
        heldItemId: pokemon.heldItemId,
        heldItemLevel: pokemon.heldItemLevel,
      })
      .from(pokemon)
      .where(and(eq(pokemon.ownerId, userId), eq(pokemon.origin, 'admin')));
    const activities = await pokemonActivities(tx, userId);
    const ids = rows.map((r) => r.id).filter((id) => !activities.has(id));
    const [{ value: owned } = { value: 0 }] = await tx
      .select({ value: count() })
      .from(pokemon)
      .where(eq(pokemon.ownerId, userId));
    if (ids.length > 0 && owned - ids.length < 1) throw new GameError(409, 'LAST_POKEMON');
    if (ids.length > 0) {
      await tx.delete(pokemon).where(and(eq(pokemon.ownerId, userId), inArray(pokemon.id, ids)));
      // Un objet tenu donné par le joueur lui revient.
      const kept = rows.filter((r) => ids.includes(r.id)).flatMap((r) => heldItemOf(r) ?? []);
      await addHeldItems(tx, userId, kept);
    }
    return { deleted: ids.length, busy: rows.length - ids.length };
  });
}
