import { and, eq, inArray } from 'drizzle-orm';
import { arenas, pokemon } from '@poke/db';
import type { Db } from '@poke/db';
import { checkArenaTeam, isHealing } from '@poke/game-core';
import type { SaveArenaInput } from '@poke/shared';
import type { ContentCache } from '../../content-cache';
import { GameError } from '../errors';
import { playerTransaction } from '../tx';
import { requireStartedProfile } from '../expeditions';
import { assertTabUnlocked, pokemonActivities, toInstance } from '../store';
import { findOwnArena } from './common';
import type { ArenaRow } from './common';

/**
 * Équipe de son arène : les Pokémon choisis sont réservés tant qu'ils la défendent (occupés pour
 * tout le reste du jeu) ; les retirer de l'équipe les libère.
 */

/**
 * Enregistre l'équipe de son arène (vide = tous ses Pokémon libérés) et son ouverture aux défis.
 * Un Pokémon ajouté doit être libre, ni K.O. ni en soins ; ceux qui la défendaient déjà restent
 * admis. L'attaque choisie de chacun est celle qu'il utilisera contre les challengers.
 */
export async function saveArena(
  db: Db,
  content: ContentCache,
  userId: string,
  input: SaveArenaInput,
  now: Date,
): Promise<ArenaRow> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  await assertTabUnlocked(db, ctx, userId, 'arenas');

  return playerTransaction(db, userId, async (tx) => {
    const current = await findOwnArena(tx, userId);
    const rows =
      input.team.length === 0
        ? []
        : await tx
            .select()
            .from(pokemon)
            .where(and(eq(pokemon.ownerId, userId), inArray(pokemon.id, input.team)));
    if (rows.length !== new Set(input.team).size) throw new GameError(404, 'POKEMON_NOT_FOUND');

    const already = new Set(current?.team ?? []);
    const added = rows.filter((r) => !already.has(r.id));
    const busy = await pokemonActivities(tx, userId);
    if (added.some((r) => busy.has(r.id))) throw new GameError(409, 'POKEMON_BUSY');
    if (added.some((r) => r.knockedOut)) throw new GameError(409, 'POKEMON_KO');
    if (added.some((r) => isHealing(r.healUntil, now))) {
      throw new GameError(409, 'POKEMON_HEALING');
    }

    const byId = new Map(rows.map((r) => [r.id, r]));
    const team = input.team.map((id, i) => ({
      ...toInstance(byId.get(id)!),
      move: input.moves[i]!,
    }));
    if (team.length > 0 || input.open) {
      const errors = checkArenaTeam(ctx, team);
      if (errors.length > 0) throw new GameError(400, 'TEAM_INVALID', { errors });
    }
    for (const m of team) {
      await tx.update(pokemon).set({ dungeonMove: m.move }).where(eq(pokemon.id, m.id));
    }
    const values = { team: input.team, open: input.open && team.length > 0, updatedAt: now };
    const [saved] = await tx
      .insert(arenas)
      .values({ ownerId: userId, ...values, createdAt: now })
      .onConflictDoUpdate({ target: arenas.ownerId, set: values })
      .returning();
    return saved!;
  });
}
