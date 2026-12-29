import { and, eq, isNull, sql } from 'drizzle-orm';
import { playerProfiles, pokemon, rewardClaims } from '@poke/db';
import type { Db } from '@poke/db';
import {
  applyItemToPokemon,
  canHoldItem,
  checkEvolution,
  checkHeldItemForm,
  collectionProgress,
  completionRewardId,
  completionTargets,
  createRng,
  evolutionOptions,
  evolvePokemon,
  expeditionCompletions,
  genderFormId,
  isCompletionReached,
  localHour,
} from '@poke/game-core';
import type { PlayerSlots } from '@poke/game-core';
import type { ProgressReward } from '@poke/content';
import type {
  ClaimRewardInput,
  EvolveInput,
  MegaEvolveInput,
  RewardClaimDto,
  UseItemInput,
} from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { playerTransaction } from './tx';
import { newSeed, requireStartedProfile } from './expeditions';
import { applyHeldTypeForm } from './held-items';
import {
  addHeldItems,
  addItems,
  assertAvailable,
  dexCatches,
  heldItemOf,
  itemQuantity,
  keptDungeonMove,
  playerSlotsNow,
  pokemonActivities,
  recordPokedex,
  takeItems,
  toInstance,
} from './store';
import type { PokemonRow } from './store';

/** Évolutions et récompenses de progression (collections, complétions d'expédition). */

/** Récompenses de progression déjà réclamées par le joueur. */
export async function listRewardClaims(db: Db, userId: string): Promise<RewardClaimDto[]> {
  const rows = await db
    .select({
      kind: rewardClaims.kind,
      rewardId: rewardClaims.rewardId,
      claimedAt: rewardClaims.claimedAt,
    })
    .from(rewardClaims)
    .where(eq(rewardClaims.ownerId, userId));
  return rows.map((r) => ({ ...r, claimedAt: r.claimedAt.toISOString() }));
}

/**
 * Fait évoluer un Pokémon disponible : vérifie l'évolution choisie (niveau, objet, bonheur,
 * heure locale du joueur), consomme l'objet éventuel et enregistre la nouvelle espèce au Pokédex.
 * Un objet tenu que la nouvelle espèce ne peut pas tenir (objet de type qui n'est plus le sien)
 * revient au joueur : `returnedHeldItemId`.
 */
export async function evolve(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
  input: EvolveInput,
  now: Date,
): Promise<{
  row: PokemonRow;
  fromSpeciesId: number;
  fromFormId: number | null;
  consumedItemId: string | null;
  returnedHeldItemId: string | null;
  newSpeciesIds: number[];
  newFormIds: number[];
}> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);

  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.id, pokemonId), eq(pokemon.ownerId, userId)));
    if (!row) throw new GameError(404, 'POKEMON_NOT_FOUND');
    await assertAvailable(tx, userId, [row], now);
    if (row.megaStone) throw new GameError(409, 'POKEMON_MEGA');

    const option = evolutionOptions(ctx, row.speciesId, row.formId, row.gender).find(
      (o) =>
        o.toSpeciesId === input.toSpeciesId &&
        (input.toFormId === undefined || o.toFormId === input.toFormId),
    );
    if (!option) throw new GameError(400, 'EVOLUTION_NOT_FOUND');
    const itemIds = [...new Set(option.methods.flatMap((m) => (m.itemId ? [m.itemId] : [])))];
    const stock = new Map(
      await Promise.all(
        itemIds.map(async (id) => [id, await itemQuantity(tx, userId, id)] as const),
      ),
    );
    const instance = toInstance(row);
    const check = checkEvolution(ctx, instance, option, {
      itemQuantity: (id) => stock.get(id) ?? 0,
      hour: localHour(now, input.utcOffsetMinutes),
    });
    if (!check.method) {
      throw new GameError(409, 'EVOLUTION_NOT_READY', {
        missing: check.methods.map((m) => m.missing),
      });
    }
    const consumedItemId = check.method.itemId;
    if (consumedItemId && !(await takeItems(tx, userId, consumedItemId, 1))) {
      throw new GameError(409, 'STOCK_CHANGED');
    }

    const evolved = evolvePokemon(ctx, instance, option.toSpeciesId, option.toFormId);
    const held = heldItemOf(row);
    const returnedHeld =
      held && !canHoldItem(ctx, { ...evolved, megaStone: null }, held.itemId) ? held : null;
    if (returnedHeld) await addHeldItems(tx, userId, [returnedHeld]);
    // Verrou optimiste : une seule évolution passe si deux demandes arrivent en même temps.
    const [updated] = await tx
      .update(pokemon)
      .set({
        speciesId: evolved.speciesId,
        formId: evolved.formId ?? null,
        ability: evolved.ability,
        xp: evolved.xp,
        ...(returnedHeld && { heldItemId: null, heldItemLevel: null }),
      })
      .where(and(eq(pokemon.id, row.id), eq(pokemon.speciesId, row.speciesId)))
      .returning();
    if (!updated) throw new GameError(409, 'POKEMON_CHANGED');

    const newInDex = await recordPokedex(tx, userId, {
      seen: [evolved.speciesId],
      caught: [updated],
      at: now,
    });
    return {
      row: updated,
      fromSpeciesId: row.speciesId,
      fromFormId: row.formId,
      consumedItemId,
      returnedHeldItemId: returnedHeld?.itemId ?? null,
      ...newInDex,
    };
  });
}

/**
 * Réclame la récompense d'une collection ou d'une complétion d'expédition (une seule fois) : objets et argent crédités, emplacements et bonus permanents actifs dès maintenant.
 */
export async function claimReward(
  db: Db,
  content: ContentCache,
  userId: string,
  input: ClaimRewardInput,
  now: Date,
): Promise<{ rewards: ProgressReward; currency: number; slots: PlayerSlots }> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const collection =
    input.kind === 'collection'
      ? ctx.content.collections.find((c) => c.id === input.rewardId)
      : undefined;
  const completion =
    input.kind === 'completion'
      ? expeditionCompletions(ctx).find((c) => c.id === input.rewardId)
      : undefined;
  const reward = collection ?? completion;
  if (!reward) throw new GameError(404, 'REWARD_NOT_FOUND');
  // Complétion : une récompense par expédition ou région complétée.
  const targetId = completion ? input.targetId : undefined;
  if (completion && !completionTargets(ctx, completion).some((t) => t.id === targetId)) {
    throw new GameError(404, 'REWARD_NOT_FOUND');
  }

  return playerTransaction(db, userId, async (tx) => {
    const progress = await dexCatches(tx, userId);
    const reached = completion
      ? isCompletionReached(ctx, completion, targetId!, progress)
      : collectionProgress(collection!, progress).complete;
    if (!reached) throw new GameError(409, 'REWARD_LOCKED');

    const inserted = await tx
      .insert(rewardClaims)
      .values({
        ownerId: userId,
        kind: input.kind,
        rewardId: completion ? completionRewardId(completion.id, targetId!) : reward.id,
        contentVersionId: ctx.content.versionId,
        claimedAt: now,
      })
      .onConflictDoNothing()
      .returning();
    if (inserted.length === 0) throw new GameError(409, 'ALREADY_CLAIMED');

    const { rewards } = reward;
    await addItems(tx, userId, rewards.items);
    const [profile] = await tx
      .update(playerProfiles)
      .set({ currency: sql`${playerProfiles.currency} + ${rewards.currency}` })
      .where(eq(playerProfiles.userId, userId))
      .returning({ currency: playerProfiles.currency });
    const slots = await playerSlotsNow(tx, ctx, userId);
    return { rewards, currency: profile?.currency ?? 0, slots };
  });
}

/**
 * Utilise un objet sur un Pokémon (Capsule, Aromate, Pilule / Patch Talent, Baie Grena, Super
 * Bonbon) : refusé s'il serait sans effet ; l'objet est consommé. Talent tiré au hasard. Possible même K.O., pas pendant une activité.
 */
export async function useItemOnPokemon(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
  input: UseItemInput,
  now: Date,
): Promise<{ row: PokemonRow; remaining: number }> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);

  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.id, pokemonId), eq(pokemon.ownerId, userId)));
    if (!row) throw new GameError(404, 'POKEMON_NOT_FOUND');
    if ((await pokemonActivities(tx, userId)).has(row.id)) throw new GameError(409, 'POKEMON_BUSY');

    // Un Pokémon Méga-Évolué garde le talent de sa forme normale.
    const result = applyItemToPokemon(
      ctx,
      { ...toInstance(row), formId: row.megaStone ? null : row.formId, originalNature: row.nature },
      input.itemId,
      { stat: input.stat },
      createRng(newSeed()),
    );
    if ('error' in result) throw new GameError(400, result.error);
    if (!(await takeItems(tx, userId, input.itemId, 1))) throw new GameError(409, 'ITEM_MISSING');

    const { ivs, natureOverride, ability, happiness, level, xp } = result.patch;
    const [updated] = await tx
      .update(pokemon)
      .set({
        ...(ivs && {
          ivHp: ivs.hp,
          ivAtk: ivs.attack,
          ivDef: ivs.defense,
          ivSpa: ivs['special-attack'],
          ivSpd: ivs['special-defense'],
          ivSpe: ivs.speed,
        }),
        ...(natureOverride !== undefined && { natureOverride }),
        ...(ability && { ability }),
        ...(happiness !== undefined && { happiness }),
        ...(level !== undefined && { level, xp }),
      })
      .where(eq(pokemon.id, row.id))
      .returning();
    // Un talent débloqué peut changer la forme qu'impose l'objet tenu (Multi-Type et sa Plaque).
    const final = ability ? await applyHeldTypeForm(tx, ctx, userId, updated!, now) : updated!;
    return { row: final, remaining: await itemQuantity(tx, userId, input.itemId) };
  });
}

/** Condition « le Pokémon est encore dans cette forme » (null = forme par défaut). */
const sameForm = (formId: number | null) =>
  formId === null ? isNull(pokemon.formId) : eq(pokemon.formId, formId);

/**
 * Méga-Évolution, ou objet de forme (Orbe Bleu, Météorites…) : le Pokémon (forme normale, pas en
 * activité) prend l'objet du sac et passe dans sa forme, enregistrée au Pokédex (elle y reste
 * s'il redevient normal).
 */
export async function megaEvolve(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
  input: MegaEvolveInput,
  now: Date,
): Promise<{ row: PokemonRow; newSpeciesIds: number[]; newFormIds: number[] }> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);

  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.id, pokemonId), eq(pokemon.ownerId, userId)));
    if (!row) throw new GameError(404, 'POKEMON_NOT_FOUND');
    if ((await pokemonActivities(tx, userId)).has(row.id)) throw new GameError(409, 'POKEMON_BUSY');
    const check = checkHeldItemForm(ctx, row, input.itemId);
    if ('error' in check) throw new GameError(400, check.error);
    if (!(await takeItems(tx, userId, input.itemId, 1))) throw new GameError(409, 'ITEM_MISSING');

    // Verrou optimiste : une seule Méga-Évolution passe si deux demandes arrivent en même temps.
    const [updated] = await tx
      .update(pokemon)
      .set({
        formId: check.form.id,
        megaStone: input.itemId,
        dungeonMove: keptDungeonMove(ctx, row, check.form.id),
      })
      .where(and(eq(pokemon.id, row.id), isNull(pokemon.megaStone), sameForm(row.formId)))
      .returning();
    if (!updated) throw new GameError(409, 'POKEMON_CHANGED');

    const newInDex = await recordPokedex(tx, userId, {
      seen: [updated.speciesId],
      caught: [updated],
      at: now,
    });
    return { row: updated, ...newInDex };
  });
}

/** Retire l'objet tenu (Méga-Gemme, objet de forme) : forme normale, et l'objet revient au sac. */
export async function megaRevert(
  db: Db,
  content: ContentCache,
  userId: string,
  pokemonId: string,
): Promise<PokemonRow> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);

  return playerTransaction(db, userId, async (tx) => {
    const [row] = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.id, pokemonId), eq(pokemon.ownerId, userId)));
    if (!row) throw new GameError(404, 'POKEMON_NOT_FOUND');
    if ((await pokemonActivities(tx, userId)).has(row.id)) throw new GameError(409, 'POKEMON_BUSY');
    if (!row.megaStone) throw new GameError(409, 'NOT_MEGA');
    // Forme normale : celle de son sexe (Némélios femelle), sinon la forme par défaut.
    const formId = genderFormId(row.speciesId, row.gender) ?? null;

    const [updated] = await tx
      .update(pokemon)
      .set({ formId, megaStone: null, dungeonMove: keptDungeonMove(ctx, row, formId) })
      .where(and(eq(pokemon.id, row.id), eq(pokemon.megaStone, row.megaStone)))
      .returning();
    if (!updated) throw new GameError(409, 'POKEMON_CHANGED');
    await addItems(tx, userId, [{ itemId: row.megaStone, quantity: 1 }]);
    return updated;
  });
}
