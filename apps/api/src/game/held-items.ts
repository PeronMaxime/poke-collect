import { and, eq, isNull } from 'drizzle-orm';
import { pokemon } from '@poke/db';
import type { Db } from '@poke/db';
import { canHoldItem, heldBonusEffect, heldTypeFormId, heldUpgradeCost } from '@poke/game-core';
import type { GameContext, HeldItem } from '@poke/game-core';
import type { HeldItemInput, UpgradeHeldItemResponse } from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { playerTransaction } from './tx';
import { requireStartedProfile } from './expeditions';
import {
  addHeldItems,
  heldItemOf,
  keptDungeonMove,
  pokemonActivities,
  recordPokedex,
  takeHeldItem,
  takeItems,
  toInstance,
} from './store';
import type { PokemonRow } from './store';

/**
 * Objets tenus à bonus (Charbon, Œuf Chance…) : les donner à un Pokémon, les lui reprendre, les
 * améliorer. Un exemplaire au niveau 1 vient du Sac (`inventory`), un exemplaire amélioré de
 * `held_item_stock` ; un objet repris y retourne selon son niveau. Améliorer consomme des
 * exemplaires identiques au niveau 1 (`balance.heldItems.upgradeCosts`).
 *
 * Un Pokémon occupé (expédition, combat, pension…) garde son objet : ses bonus sont lus au
 * résultat de l'activité, qui ne doit pas changer en cours de route.
 *
 * Multi-Type : donner ou reprendre une Plaque change aussi la forme du Pokémon dont le talent prend
 * le type de l'objet tenu (`applyHeldTypeForm`).
 */

/** Refuse un objet qui ne se tient pas pour un bonus. */
function assertHeldBonusItem(ctx: GameContext, itemId: string) {
  if (!heldBonusEffect(ctx, itemId)) throw new GameError(400, 'NOT_A_HELD_ITEM');
}

/** Pokémon du joueur, disponible (sans activité), lu dans la transaction. */
async function availablePokemon(tx: Db, userId: string, pokemonId: string): Promise<PokemonRow> {
  const [row] = await tx
    .select()
    .from(pokemon)
    .where(and(eq(pokemon.id, pokemonId), eq(pokemon.ownerId, userId)));
  if (!row) throw new GameError(404, 'POKEMON_NOT_FOUND');
  if ((await pokemonActivities(tx, userId)).has(row.id)) throw new GameError(409, 'POKEMON_BUSY');
  return row;
}

/** Condition « le Pokémon tient encore ce qu'on a lu » (verrou optimiste des mises à jour). */
function stillHolding(row: PokemonRow) {
  return row.heldItemId === null
    ? and(eq(pokemon.id, row.id), isNull(pokemon.heldItemId))
    : and(
        eq(pokemon.id, row.id),
        eq(pokemon.heldItemId, row.heldItemId),
        eq(pokemon.heldItemLevel, row.heldItemLevel ?? 1),
      );
}

/** Écrit l'objet tenu du Pokémon ; `POKEMON_CHANGED` s'il a changé depuis la lecture. */
async function setHeld(tx: Db, row: PokemonRow, held: HeldItem | null): Promise<PokemonRow> {
  const [updated] = await tx
    .update(pokemon)
    .set({ heldItemId: held?.itemId ?? null, heldItemLevel: held?.level ?? null })
    .where(stillHolding(row))
    .returning();
  if (!updated) throw new GameError(409, 'POKEMON_CHANGED');
  return updated;
}

/**
 * Forme que le talent et l'objet tenu imposent au Pokémon (Multi-Type : Plaque Flamme → Arceus
 * Feu, sans Plaque → forme normale), écrite avec son attaque de donjon (oubliée si la forme n'a
 * plus son type) ; une forme nouvelle est enregistrée au Pokédex. Pokémon non concerné ou déjà
 * dans la bonne forme : rendu tel quel. À appeler dans la transaction qui change l'objet ou le
 * talent.
 */
export async function applyHeldTypeForm(
  tx: Db,
  ctx: GameContext,
  userId: string,
  row: PokemonRow,
  now: Date,
): Promise<PokemonRow> {
  const formId = heldTypeFormId(ctx, { ...toInstance(row), megaStone: row.megaStone });
  if (formId === undefined || formId === row.formId) return row;
  const [updated] = await tx
    .update(pokemon)
    .set({ formId, dungeonMove: keptDungeonMove(ctx, row, formId) })
    .where(
      and(
        eq(pokemon.id, row.id),
        row.formId === null ? isNull(pokemon.formId) : eq(pokemon.formId, row.formId),
      ),
    )
    .returning();
  if (!updated) throw new GameError(409, 'POKEMON_CHANGED');
  if (formId !== null) {
    await recordPokedex(tx, userId, { seen: [updated.speciesId], caught: [updated], at: now });
  }
  return updated;
}

/**
 * Donne au Pokémon (disponible) l'objet choisi, à ce niveau ; celui qu'il tenait revient au
 * joueur. Une Plaque, qu'Arceus seul peut tenir, change aussi sa forme s'il a Multi-Type. Refus :
 * `NOT_A_HELD_ITEM`, `CANNOT_HOLD_ITEM` (objet d'un autre type, Plaque d'un autre Pokémon qu'Arceus), `ITEM_MISSING` (aucun
 * exemplaire à ce niveau), `POKEMON_BUSY`, `POKEMON_NOT_FOUND`, `POKEMON_CHANGED`.
 */
export async function holdItem(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
  input: HeldItemInput,
  now: Date,
): Promise<PokemonRow> {
  const ctx = await content.get();
  assertHeldBonusItem(ctx, input.itemId);
  await requireStartedProfile(db, userId);

  return playerTransaction(db, userId, async (tx) => {
    const row = await availablePokemon(tx, userId, pokemonId);
    if (!canHoldItem(ctx, row, input.itemId)) throw new GameError(400, 'CANNOT_HOLD_ITEM');
    if (!(await takeHeldItem(tx, userId, input.itemId, input.level))) {
      throw new GameError(409, 'ITEM_MISSING');
    }
    const previous = heldItemOf(row);
    if (previous) await addHeldItems(tx, userId, [previous]);
    const updated = await setHeld(tx, row, { itemId: input.itemId, level: input.level });
    return applyHeldTypeForm(tx, ctx, userId, updated, now);
  });
}

/**
 * Reprend l'objet tenu du Pokémon (disponible) ; sans sa Plaque, un Pokémon à Multi-Type retrouve
 * sa forme normale. Refus : `NO_HELD_ITEM`, `POKEMON_BUSY`…
 */
export async function removeHeldItem(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
  now: Date,
): Promise<PokemonRow> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  return playerTransaction(db, userId, async (tx) => {
    const row = await availablePokemon(tx, userId, pokemonId);
    const held = heldItemOf(row);
    if (!held) throw new GameError(409, 'NO_HELD_ITEM');
    await addHeldItems(tx, userId, [held]);
    const updated = await setHeld(tx, row, null);
    return applyHeldTypeForm(tx, ctx, userId, updated, now);
  });
}

/** Exemplaires au niveau 1 consommés pour améliorer ; `HELD_ITEM_MAX_LEVEL` au niveau maximal. */
function upgradeCostOf(ctx: GameContext, level: number): number {
  const cost = heldUpgradeCost(ctx, level);
  if (cost === null) throw new GameError(409, 'HELD_ITEM_MAX_LEVEL');
  return cost;
}

/**
 * Améliore l'objet que tient le Pokémon (disponible) : il passe au niveau suivant contre des
 * exemplaires identiques au niveau 1 du Sac. Refus : `NO_HELD_ITEM`, `HELD_ITEM_MAX_LEVEL`,
 * `NOT_ENOUGH_ITEMS`, `POKEMON_BUSY`…
 */
export async function upgradePokemonHeldItem(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
): Promise<PokemonRow> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  return playerTransaction(db, userId, async (tx) => {
    const row = await availablePokemon(tx, userId, pokemonId);
    const held = heldItemOf(row);
    if (!held) throw new GameError(409, 'NO_HELD_ITEM');
    assertHeldBonusItem(ctx, held.itemId);
    const cost = upgradeCostOf(ctx, held.level);
    if (!(await takeItems(tx, userId, held.itemId, cost))) {
      throw new GameError(409, 'NOT_ENOUGH_ITEMS');
    }
    return setHeld(tx, row, { itemId: held.itemId, level: held.level + 1 });
  });
}

/**
 * Améliore un exemplaire du Sac qu'aucun Pokémon ne tient : il passe au niveau suivant contre des
 * exemplaires identiques au niveau 1 (au niveau 1, l'exemplaire lui-même en plus du coût).
 * Refus : `NOT_A_HELD_ITEM`, `HELD_ITEM_MAX_LEVEL`, `ITEM_MISSING`, `NOT_ENOUGH_ITEMS`.
 */
export async function upgradeBagHeldItem(
  db: Db,
  content: ContentCache,
  userId: string,
  input: HeldItemInput,
): Promise<UpgradeHeldItemResponse> {
  const ctx = await content.get();
  assertHeldBonusItem(ctx, input.itemId);
  const cost = upgradeCostOf(ctx, input.level);
  await requireStartedProfile(db, userId);
  return playerTransaction(db, userId, async (tx) => {
    if (!(await takeHeldItem(tx, userId, input.itemId, input.level))) {
      throw new GameError(409, 'ITEM_MISSING');
    }
    if (!(await takeItems(tx, userId, input.itemId, cost))) {
      throw new GameError(409, 'NOT_ENOUGH_ITEMS');
    }
    const upgraded = { itemId: input.itemId, level: input.level + 1 };
    await addHeldItems(tx, userId, [upgraded]);
    return upgraded;
  });
}
