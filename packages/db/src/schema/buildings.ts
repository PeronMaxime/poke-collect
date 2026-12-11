import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import type { ItemStack } from '@poke/content';
import type { AbilityHolder, AssistantPost, DaycareParent, DigBonuses } from '@poke/game-core';
import { contentVersions } from './content';
import { ownerId } from './game-columns';
import { pokemon } from './pokemon';

/**
 * Bâtiments : assistants, œufs et pensions, fossiles du Laboratoire, parcelles de la ferme, fouilles des
 * souterrains.
 */

/**
 * Assistants : un Pokémon affecté à une place d'un bâtiment (une pension, une place de la
 * couveuse, du Laboratoire ou du Centre Pokémon) y apporte les effets de son talent. Il reste occupé tant
 * qu'il y est affecté. Un assistant par place.
 */
export const assistants = pgTable(
  'assistants',
  {
    ownerId: ownerId(),
    post: text('post').$type<AssistantPost>().notNull(),
    /** Place du bâtiment (pension, place de la couveuse, du Laboratoire ou du Centre). */
    slotIndex: smallint('slot_index').notNull().default(0),
    pokemonId: uuid('pokemon_id')
      .notNull()
      .references(() => pokemon.id, { onDelete: 'cascade' }),
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.ownerId, t.post, t.slotIndex] }),
    uniqueIndex('assistants_pokemon').on(t.pokemonId),
  ],
);

/**
 * Œufs en couveuse ou rangés dans le sac. Les parents sont figés au moment de la ponte (`parents`) : l'éclosion se
 * calcule avec le seed et la version de contenu de la ponte, même si un parent a été transféré.
 */
export const eggs = pgTable(
  'eggs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: ownerId(),
    speciesId: integer('species_id').notNull(),
    /** Forme de l'œuf (régionale, héritée de la mère) ; null = forme par défaut. */
    formId: integer('form_id'),
    parentAId: uuid('parent_a_id').references(() => pokemon.id, { onDelete: 'set null' }),
    parentBId: uuid('parent_b_id').references(() => pokemon.id, { onDelete: 'set null' }),
    parents: jsonb('parents').$type<[DaycareParent, DaycareParent]>().notNull(),
    motherIndex: smallint('mother_index').notNull().default(0),
    /**
     * Place de la couveuse (son assistant agit sur la durée d'éclosion) ; null = œuf rangé dans le
     * sac, pas encore couvé.
     */
    slotIndex: smallint('slot_index'),
    /** Assistant de la Pension au ramassage (son talent agit à l'éclosion) ; null = aucun. */
    helper: jsonb('helper').$type<AbilityHolder>(),
    contentVersionId: integer('content_version_id')
      .notNull()
      .references(() => contentVersions.id),
    laidAt: timestamp('laid_at', { withTimezone: true }).notNull().defaultNow(),
    /** Mise en couveuse (null tant que l'œuf est dans le sac). */
    incubatedAt: timestamp('incubated_at', { withTimezone: true }),
    /** Éclosion prévue (null tant que l'œuf est dans le sac). */
    hatchAt: timestamp('hatch_at', { withTimezone: true }),
    seed: bigint('seed', { mode: 'number' }).notNull(),
    hatched: boolean('hatched').notNull().default(false),
    /** Notification push « prêt à éclore » envoyée. */
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    hatchedPokemonId: uuid('hatched_pokemon_id').references(() => pokemon.id, {
      onDelete: 'set null',
    }),
  },
  (t) => [
    index('eggs_owner_hatched').on(t.ownerId, t.hatched),
    // Index des clés étrangères vers `pokemon` : sans eux, chaque Pokémon supprimé (transfert)
    // parcourt toute la table, qui garde les œufs éclos de tous les joueurs.
    index('eggs_parent_a')
      .on(t.parentAId)
      .where(sql`${t.parentAId} is not null`),
    index('eggs_parent_b')
      .on(t.parentBId)
      .where(sql`${t.parentBId} is not null`),
    index('eggs_hatched_pokemon')
      .on(t.hatchedPokemonId)
      .where(sql`${t.hatchedPokemonId} is not null`),
    index('eggs_to_notify')
      .on(t.hatchAt)
      .where(sql`${t.hatched} = false and ${t.notifiedAt} is null`),
  ],
);

/**
 * Laboratoire : fossiles en cours de restauration. Le fossile est consommé au dépôt ; le Pokémon se
 * calcule à la restauration, avec le seed et la version de contenu du dépôt.
 */
export const fossilRevivals = pgTable(
  'fossil_revivals',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: ownerId(),
    itemId: text('item_id').notNull(),
    speciesId: integer('species_id').notNull(),
    formId: integer('form_id'),
    level: smallint('level').notNull(),
    contentVersionId: integer('content_version_id')
      .notNull()
      .references(() => contentVersions.id),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    readyAt: timestamp('ready_at', { withTimezone: true }).notNull(),
    seed: bigint('seed', { mode: 'number' }).notNull(),
    /** Place du Laboratoire (son assistant agit sur la restauration). */
    slotIndex: smallint('slot_index').notNull().default(0),
    /** Assistant du Laboratoire au dépôt (son talent agit à la restauration) ; null = aucun. */
    helper: jsonb('helper').$type<AbilityHolder>(),
    /** Pokémon récupéré (null = encore au Laboratoire). */
    revivedAt: timestamp('revived_at', { withTimezone: true }),
    /** Notification push « fossile restauré » envoyée. */
    notifiedAt: timestamp('notified_at', { withTimezone: true }),
    pokemonId: uuid('pokemon_id').references(() => pokemon.id, { onDelete: 'set null' }),
  },
  (t) => [
    index('fossil_revivals_owner_active')
      .on(t.ownerId)
      .where(sql`${t.revivedAt} is null`),
    index('fossil_revivals_to_notify')
      .on(t.readyAt)
      .where(sql`${t.revivedAt} is null and ${t.notifiedAt} is null`),
    // Clé étrangère vers `pokemon` : évite un parcours de la table à chaque Pokémon transféré.
    index('fossil_revivals_pokemon')
      .on(t.pokemonId)
      .where(sql`${t.pokemonId} is not null`),
  ],
);

/**
 * Ferme à baies : une baie plantée par parcelle (ligne supprimée à la récolte). Elle ne pousse que
 * tant que le champ a un assistant de type Eau : `ready_at` est alors la maturité prévue ; sans
 * lui, la pousse est en pause (`ready_at` null) avec `remaining_ms` à faire.
 */
export const berryPlots = pgTable(
  'berry_plots',
  {
    ownerId: ownerId(),
    /** Parcelle du champ (0 à 8). */
    plotIndex: smallint('plot_index').notNull(),
    itemId: text('item_id').notNull(),
    plantedAt: timestamp('planted_at', { withTimezone: true }).notNull().defaultNow(),
    growMs: integer('grow_ms').notNull(),
    remainingMs: integer('remaining_ms').notNull(),
    readyAt: timestamp('ready_at', { withTimezone: true }),
    /** Baies récoltées à maturité (tirées à la plantation). */
    yield: smallint('yield').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.plotIndex] })],
);

/** Pension : un couple par emplacement, tant qu'il y est déposé (ligne supprimée au retrait). */
export const daycareSlots = pgTable(
  'daycare_slots',
  {
    id: serial('id').primaryKey(),
    ownerId: ownerId(),
    slotIndex: smallint('slot_index').notNull(),
    parentAId: uuid('parent_a_id').references(() => pokemon.id, { onDelete: 'set null' }),
    parentBId: uuid('parent_b_id').references(() => pokemon.id, { onDelete: 'set null' }),
    /** Objets tenus (réservés dans l'inventaire, rendus au retrait). */
    heldItemAId: text('held_item_a_id'),
    heldItemBId: text('held_item_b_id'),
    /** Début du cycle de ponte en cours (dépôt, ou dernier ramassage). */
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    /** Dépôt du couple : l'XP gagnée en pension se compte depuis ce moment (rendue au retrait). */
    depositedAt: timestamp('deposited_at', { withTimezone: true }).notNull().defaultNow(),
    /** Dépôt de chaque parent (déposés un par un) : son XP se compte depuis ce moment. */
    parentADepositedAt: timestamp('parent_a_deposited_at', { withTimezone: true }),
    parentBDepositedAt: timestamp('parent_b_deposited_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('daycare_slots_owner_slot').on(t.ownerId, t.slotIndex),
    // Clés étrangères vers `pokemon` : évitent un parcours de la table à chaque Pokémon transféré.
    index('daycare_slots_parent_a')
      .on(t.parentAId)
      .where(sql`${t.parentAId} is not null`),
    index('daycare_slots_parent_b')
      .on(t.parentBId)
      .where(sql`${t.parentBId} is not null`),
  ],
);

/**
 * Souterrains : une seule galerie, donc une fouille en cours au plus par joueur. Les Pokémon envoyés y restent occupés jusqu'à la
 * réclamation (ligne gardée, avec `claimed_at` et le butin) ou au rappel (ligne supprimée, rien de
 * rapporté). Le butin se calcule à la réclamation avec la graine, la durée, le nombre de Pokémon,
 * les paliers ouverts au départ et la version de contenu du départ.
 */
export const undergroundDigs = pgTable(
  'underground_digs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: ownerId(),
    /** Pokémon envoyés, dans l'ordre du choix. */
    team: jsonb('team').$type<string[]>().notNull(),
    /** Durée choisie au départ. */
    minutes: integer('minutes').notNull(),
    /** Paliers ouverts au joueur au départ (conditions remplies). */
    tierIds: jsonb('tier_ids').$type<string[]>().notNull(),
    /**
     * Parcours choisi au départ : une zone par palier, dans l'ordre de la descente (vide : les zones
     * par défaut, fouilles d'avant les paliers à plusieurs zones).
     */
    route: jsonb('route').$type<string[]>().notNull().default([]),
    contentVersionId: integer('content_version_id')
      .notNull()
      .references(() => contentVersions.id),
    seed: bigint('seed', { mode: 'number' }).notNull(),
    /** Bonus des talents figés au départ (null : fouille d'avant les talents de fouille, sans bonus). */
    bonuses: jsonb('bonuses').$type<DigBonuses>(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull().defaultNow(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    /** Réclamation (null = fouille encore en cours ou à réclamer). */
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    /** Objets rapportés, enregistrés à la réclamation. */
    loot: jsonb('loot').$type<ItemStack[]>(),
  },
  (t) => [
    uniqueIndex('underground_digs_owner_active')
      .on(t.ownerId)
      .where(sql`${t.claimedAt} is null`),
    check('underground_digs_minutes_positive', sql`${t.minutes} > 0`),
  ],
);
