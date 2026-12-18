import { z } from 'zod';
import type {
  ArenaBattleResult,
  ArenaStakes,
  DungeonCommand,
  DungeonOutcome,
  DungeonSetup,
} from '@poke/game-core';
import { dungeonMoveSchema } from './battles';
import { utcOffsetSchema } from './internal';
import type { FavoritePokemonDto } from './profile';

/**
 * Arènes des joueurs : son arène (équipe, ouverture), les arènes des autres à défier, le combat
 * d'arène en cours et le journal des défenses.
 */

/** Une attaque par Pokémon de l'équipe. */
const oneMovePerMember = {
  check: (i: { team: string[]; moves: unknown[] }) => i.moves.length === i.team.length,
  message: { message: 'Une attaque par Pokémon', path: ['moves'] },
};

/**
 * Équipe de son arène, dans l'ordre où elle combat (vide = Pokémon tous libérés), et ouverture
 * aux défis. Une arène sans Pokémon ne peut pas être ouverte.
 */
export const saveArenaInputSchema = z
  .object({
    team: z.array(z.uuid()).max(6),
    moves: z.array(dungeonMoveSchema).max(6),
    open: z.boolean(),
  })
  .refine(oneMovePerMember.check, oneMovePerMember.message);

export type SaveArenaInput = z.infer<typeof saveArenaInputSchema>;

/** Équipe du challenger, dans l'ordre, avec l'attaque de chacun (l'arène est dans l'adresse). */
export const startArenaBattleInputSchema = z
  .object({
    team: z.array(z.uuid()).min(1).max(6),
    moves: z.array(dungeonMoveSchema).min(1).max(6),
    utcOffsetMinutes: utcOffsetSchema.optional(),
  })
  .refine(oneMovePerMember.check, oneMovePerMember.message);

export type StartArenaBattleInput = z.infer<typeof startArenaBattleInputSchema>;

/** Les deux renommées du joueur et ses Points Combat. */
export interface ArenaRatingsDto {
  trainerRenown: number;
  championRenown: number;
  battlePoints: number;
}

/** Son arène. */
export interface MyArenaDto {
  id: string;
  /** Pokémon qui la défendent, dans l'ordre (réservés tant qu'ils y sont). */
  team: string[];
  open: boolean;
  wins: number;
  losses: number;
  /** Défenses terminées depuis la dernière lecture du journal. */
  unseenDefenses: number;
}

/** Ce qu'un combat d'arène réclamé a fait au challenger. */
export interface StoredArenaBattleResult extends ArenaBattleResult {
  /** Renommée de dresseur gagnée (positive) ou perdue (négative), et après le combat. */
  renownDelta: number;
  renownAfter: number;
  /** Renommée de champion gagnée ou perdue par le propriétaire de l'arène. */
  championRenownDelta: number;
  battlePoints: number;
}

/** Combat d'arène (même déroulé qu'un combat de dresseur). */
export interface ArenaBattleDto {
  id: string;
  arenaId: string;
  championName: string;
  team: string[];
  setup: DungeonSetup;
  commands: DungeonCommand[];
  fledAtMs: number | null;
  contentVersionId: number;
  startedAt: string;
  endsAt: string;
  claimedAt: string | null;
  resultSeenAt: string | null;
  outcome: DungeonOutcome | null;
  result: StoredArenaBattleResult | null;
}

export interface ArenasResponse {
  serverTime: string;
  ratings: ArenaRatingsDto;
  /** Son arène ; null tant qu'il n'en a jamais enregistré. */
  arena: MyArenaDto | null;
  /** Combat d'arène en cours (ou terminé, pas encore réclamé). */
  active: ArenaBattleDto | null;
  /** Dernier combat réclamé (résultat à montrer s'il n'a pas été vu). */
  last: ArenaBattleDto | null;
  /** Fin de repos après son dernier combat d'arène ; null = aucun repos. */
  cooldownUntil: string | null;
}

/** Une arène d'un autre joueur, sans son équipe (secrète jusqu'au combat). */
export interface ArenaListEntryDto {
  id: string;
  championName: string;
  favorite: FavoritePokemonDto | null;
  championRenown: number;
  wins: number;
  losses: number;
  /** Arène déjà défiée récemment : date où elle pourra l'être de nouveau ; null = libre. */
  restedUntil: string | null;
  /** Ce que la victoire ou la défaite rapporterait ou coûterait. */
  stakes: ArenaStakes;
}

export interface ArenaListResponse {
  serverTime: string;
  arenas: ArenaListEntryDto[];
}

/** Un Pokémon d'un combat du journal des défenses, tel qu'il était au combat. */
export interface ArenaDefenseFighterDto {
  speciesId: number;
  formId: number | null;
  level: number;
  isShiny: boolean;
  /** Mis K.O. pendant le combat. */
  knockedOut: boolean;
}

/** Un combat livré dans son arène, vu par le champion. */
export interface ArenaDefenseDto {
  id: string;
  challengerName: string;
  /** Vu par le champion : `win` = défense réussie. */
  outcome: 'win' | 'loss';
  renownDelta: number;
  at: string;
  /** Équipe du challenger, dans son ordre de départ. */
  challengerTeam: ArenaDefenseFighterDto[];
  /** Équipe de l'arène au moment du combat (elle a pu changer depuis). */
  championTeam: ArenaDefenseFighterDto[];
}

export interface ArenaJournalResponse {
  defenses: ArenaDefenseDto[];
}

export interface ClaimArenaBattleResponse {
  battle: ArenaBattleDto;
  ratings: ArenaRatingsDto;
}
