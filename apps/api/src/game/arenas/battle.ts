import { and, desc, eq, inArray, isNotNull, isNull, max, sql } from 'drizzle-orm';
import { arenaBattles, arenas, playerProfiles, pokemon } from '@poke/db';
import type { Db } from '@poke/db';
import {
  arenaChallengeStatus,
  buildArenaSetup,
  checkArenaTeam,
  simulateDungeon,
} from '@poke/game-core';
import type { DungeonCommand } from '@poke/game-core';
import type {
  ArenaBattleDto,
  CombatItemInput,
  StartArenaBattleInput,
  StoredArenaBattleResult,
  SwitchDungeonInput,
} from '@poke/shared';
import type { ContentCache } from '../../content-cache';
import { GameError } from '../errors';
import { playerTransaction } from '../tx';
import { combatHealCommand, commandAtMs } from '../dungeons';
import { newSeed, requireStartedProfile, startHour } from '../expeditions';
import { assertAvailable, assertTabUnlocked, takeItems, toInstance } from '../store';

/**
 * Combats d'arène : le challenger affronte en temps réel l'équipe d'un autre joueur, jouée par
 * l'ordinateur. Comme un combat de dresseur, la mise en place est figée au départ et le combat se
 * recalcule à partir d'elle et des ordres du challenger ; il se règle à la réclamation
 * (`claim.ts`).
 */

/** Un combat d'arène tel qu'il est enregistré. */
export type ArenaBattleRow = typeof arenaBattles.$inferSelect;

/** Le combat tel que le jeu le reçoit ; `championName` : nom du propriétaire de l'arène. */
export function toArenaBattleDto(row: ArenaBattleRow, championName: string): ArenaBattleDto {
  return {
    id: row.id,
    arenaId: row.arenaId,
    championName,
    team: row.team,
    setup: row.setup,
    commands: row.commands,
    fledAtMs: row.fledAtMs,
    contentVersionId: row.contentVersionId,
    startedAt: row.startedAt.toISOString(),
    endsAt: row.endsAt.toISOString(),
    claimedAt: row.claimedAt?.toISOString() ?? null,
    resultSeenAt: row.resultSeenAt?.toISOString() ?? null,
    outcome: row.outcome,
    result: (row.result as StoredArenaBattleResult | null) ?? null,
  };
}

/** Nom du champion d'une arène (vide si le compte a disparu entre-temps). */
export async function championName(db: Db, arenaId: string): Promise<string> {
  const [row] = await db
    .select({ name: playerProfiles.trainerName })
    .from(arenas)
    .innerJoin(playerProfiles, eq(playerProfiles.userId, arenas.ownerId))
    .where(eq(arenas.id, arenaId));
  return row?.name ?? '';
}

/** Combat d'arène en cours (ou terminé, pas encore réclamé) du joueur. */
export async function activeArenaBattle(db: Db, userId: string) {
  const [row] = await db
    .select()
    .from(arenaBattles)
    .where(and(eq(arenaBattles.ownerId, userId), isNull(arenaBattles.claimedAt)));
  return row;
}

/** Dernier combat d'arène réclamé du joueur (résultat à montrer s'il ne l'a pas vu). */
export async function lastArenaBattle(db: Db, userId: string) {
  const [row] = await db
    .select()
    .from(arenaBattles)
    .where(and(eq(arenaBattles.ownerId, userId), isNotNull(arenaBattles.claimedAt)))
    .orderBy(desc(arenaBattles.claimedAt))
    .limit(1);
  return row;
}

/** Fin de son dernier combat d'arène réclamé (début du repos) ; null = aucun. */
export async function lastArenaBattleEnd(db: Db, userId: string): Promise<Date | null> {
  const last = await lastArenaBattle(db, userId);
  if (!last) return null;
  const endedAtMs = (last.result as StoredArenaBattleResult | null)?.endedAtMs;
  return endedAtMs === undefined ? last.claimedAt : new Date(last.startedAt.getTime() + endedAtMs);
}

/** Le joueur a vu le résultat d'un combat réclamé. */
export async function markArenaResultSeen(db: Db, userId: string, battleId: string, now: Date) {
  await db
    .update(arenaBattles)
    .set({ resultSeenAt: now })
    .where(
      and(
        eq(arenaBattles.id, battleId),
        eq(arenaBattles.ownerId, userId),
        isNotNull(arenaBattles.claimedAt),
        isNull(arenaBattles.resultSeenAt),
      ),
    );
}

/** Millisecondes écoulées depuis le départ, au plus le temps imparti. */
function arenaElapsedMs(battle: ArenaBattleRow, now: Date): number {
  return Math.max(
    0,
    Math.min(now.getTime() - battle.startedAt.getTime(), battle.setup.timeLimitMs),
  );
}

/** État du combat à l'instant `now`. */
export function arenaBattleState(battle: ArenaBattleRow, now: Date) {
  return simulateDungeon(
    battle.setup,
    battle.commands,
    battle.fledAtMs,
    arenaElapsedMs(battle, now),
  ).state;
}

/** Arène à défier, ses Pokémon (avec leurs attaques) dans l'ordre ; 404 si fermée ou vide. */
async function challengedArena(db: Db, userId: string, arenaId: string) {
  const [arena] = await db
    .select()
    .from(arenas)
    .where(and(eq(arenas.id, arenaId), eq(arenas.open, true)));
  if (!arena || arena.team.length === 0) throw new GameError(404, 'ARENA_NOT_FOUND');
  // Seule sa propre arène est refusée : ses profils secondaires (bêta) peuvent s'affronter.
  if (arena.ownerId === userId) throw new GameError(409, 'ARENA_OWN');
  const rows = await db
    .select()
    .from(pokemon)
    .where(and(eq(pokemon.ownerId, arena.ownerId), inArray(pokemon.id, arena.team)));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const team = arena.team.flatMap((id) => {
    const row = byId.get(id);
    return row ? [{ ...toInstance(row), move: row.dungeonMove ?? null }] : [];
  });
  if (team.length === 0) throw new GameError(404, 'ARENA_NOT_FOUND');
  return { arena, team };
}

/**
 * Lance un combat dans l'arène d'un autre joueur : l'onglet débloqué, aucun autre combat d'arène
 * en cours, le repos écoulé (après son dernier combat d'arène, et après le dernier contre cette
 * arène), une équipe valide et disponible. Fige la mise en place avec l'équipe actuelle du
 * champion.
 */
export async function startArenaBattle(
  db: Db,
  content: ContentCache,
  userId: string,
  arenaId: string,
  input: StartArenaBattleInput,
  now: Date,
): Promise<ArenaBattleRow> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  await assertTabUnlocked(db, ctx, userId, 'arenas');
  const { arena, team: champion } = await challengedArena(db, userId, arenaId);

  return playerTransaction(db, userId, async (tx) => {
    if (await activeArenaBattle(tx, userId)) throw new GameError(409, 'ARENA_BUSY');
    const [lastAgainst] = await tx
      .select({ at: max(arenaBattles.startedAt) })
      .from(arenaBattles)
      .where(and(eq(arenaBattles.ownerId, userId), eq(arenaBattles.arenaId, arena.id)));
    const status = arenaChallengeStatus(
      ctx.balance.arenas,
      await lastArenaBattleEnd(tx, userId),
      lastAgainst?.at ?? null,
      now,
    );
    if (status.state !== 'available') {
      const code = status.state === 'rested' ? 'ARENA_RESTED' : 'ARENA_COOLDOWN';
      throw new GameError(409, code, { until: status.until.toISOString() });
    }

    const rows = await tx
      .select()
      .from(pokemon)
      .where(and(eq(pokemon.ownerId, userId), inArray(pokemon.id, input.team)));
    if (rows.length !== new Set(input.team).size) throw new GameError(404, 'POKEMON_NOT_FOUND');
    await assertAvailable(tx, userId, rows, now);
    const byId = new Map(rows.map((r) => [r.id, r]));
    const team = input.team.map((id, i) => ({
      ...toInstance(byId.get(id)!),
      move: input.moves[i]!,
    }));
    const errors = checkArenaTeam(ctx, team);
    if (errors.length > 0) throw new GameError(400, 'TEAM_INVALID', { errors });

    for (const m of team) {
      await tx.update(pokemon).set({ dungeonMove: m.move }).where(eq(pokemon.id, m.id));
    }
    const hour = startHour(now, input.utcOffsetMinutes);
    const setup = buildArenaSetup(ctx, champion, team, newSeed(), hour);
    const [row] = await tx
      .insert(arenaBattles)
      .values({
        ownerId: userId,
        arenaId: arena.id,
        team: input.team,
        setup,
        contentVersionId: ctx.content.versionId,
        startedAt: now,
        endsAt: new Date(now.getTime() + setup.timeLimitMs),
      })
      .returning();
    return row!;
  });
}

/** Combat d'arène du joueur, pas encore réclamé. */
export async function findArenaBattle(
  db: Db,
  userId: string,
  battleId: string,
): Promise<ArenaBattleRow> {
  const [battle] = await db
    .select()
    .from(arenaBattles)
    .where(and(eq(arenaBattles.id, battleId), eq(arenaBattles.ownerId, userId)));
  if (!battle) throw new GameError(404, 'BATTLE_NOT_FOUND');
  if (battle.claimedAt) throw new GameError(409, 'ALREADY_CLAIMED');
  return battle;
}

/** Ajoute un ordre du challenger au combat (s'il n'est pas réclamé entre-temps). */
async function appendCommand(db: Db, battleId: string, command: DungeonCommand) {
  const [updated] = await db
    .update(arenaBattles)
    .set({ commands: sql`${arenaBattles.commands} || ${JSON.stringify([command])}::jsonb` })
    .where(and(eq(arenaBattles.id, battleId), isNull(arenaBattles.claimedAt)))
    .returning();
  if (!updated) throw new GameError(409, 'ALREADY_CLAIMED');
  return updated;
}

/** Envoie un Pokémon au combat (instant recalé comme pour un combat de dresseur). */
export async function switchArenaMember(
  db: Db,
  userId: string,
  battleId: string,
  input: SwitchDungeonInput,
  now: Date,
): Promise<ArenaBattleRow> {
  return playerTransaction(db, userId, async (tx) => {
    const battle = await findArenaBattle(tx, userId, battleId);
    const atMs = commandAtMs(input.atMs, arenaElapsedMs(battle, now), battle.commands);
    const state = simulateDungeon(battle.setup, battle.commands, battle.fledAtMs, atMs).state;
    if (state.outcome !== null) throw new GameError(409, 'BATTLE_FINISHED');
    if (input.member >= battle.team.length || state.hp[input.member] === 0) {
      throw new GameError(409, 'MEMBER_KO');
    }
    if (input.member === state.active) throw new GameError(409, 'MEMBER_ACTIVE');
    if (state.recallReadyAt[input.member]! > atMs) throw new GameError(409, 'MEMBER_RECALLED');
    return appendCommand(tx, battle.id, { atMs, member: input.member });
  });
}

/** Donne un objet de soin (consommé) au Pokémon actif. */
export async function useArenaItem(
  db: Db,
  content: ContentCache,
  userId: string,
  battleId: string,
  input: CombatItemInput,
  now: Date,
): Promise<ArenaBattleRow> {
  const ctx = await content.get();
  return playerTransaction(db, userId, async (tx) => {
    const battle = await findArenaBattle(tx, userId, battleId);
    const elapsed = arenaElapsedMs(battle, now);
    const command = combatHealCommand(ctx, battle, input, elapsed, 'BATTLE_FINISHED');
    if (!(await takeItems(tx, userId, input.itemId, 1))) {
      throw new GameError(409, 'ITEM_MISSING', { itemId: input.itemId });
    }
    return appendCommand(tx, battle.id, command);
  });
}

/** Fuite : le combat s'arrête, compté comme une défaite (renommée perdue). */
export async function fleeArenaBattle(
  db: Db,
  userId: string,
  battleId: string,
  now: Date,
): Promise<void> {
  await playerTransaction(db, userId, async (tx) => {
    const battle = await findArenaBattle(tx, userId, battleId);
    if (arenaBattleState(battle, now).outcome !== null) return;
    await tx
      .update(arenaBattles)
      .set({ fledAtMs: arenaElapsedMs(battle, now) })
      .where(
        and(
          eq(arenaBattles.id, battle.id),
          isNull(arenaBattles.claimedAt),
          isNull(arenaBattles.fledAtMs),
        ),
      );
  });
}
