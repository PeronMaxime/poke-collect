import type { ArenaSettings } from '@poke/content';
import type { GameContext } from './context';
import { applyTeamXp, defeatedXp } from './expedition';
import type { TeamMember, TeamMemberResult } from './expedition';
import type { PokemonInstance } from './pokemon';
import { NO_BONUSES } from './progression';
import type { PlayerBonuses } from './progression';
import { abilityBonuses, abilityHappiness } from './abilities';
import { buildCombatSetup, hasInvalidMove, simulateDungeon, playerFighters } from './dungeon';
import type { DungeonCommand, DungeonMove, DungeonOutcome, DungeonSetup } from './dungeon';
import { MAX_MEGAS_PER_TEAM, megaCount } from './mega';
import type { BattleError } from './battle';

/**
 * Arènes des joueurs : un joueur (le champion) y place une équipe de ses Pokémon, que les autres
 * (les challengers) affrontent dans le combat en temps réel des dresseurs, l'ordinateur jouant le
 * champion. Chaque combat déplace deux renommées, comme un classement Elo : celle de dresseur du
 * challenger contre celle de champion du propriétaire. Une victoire du challenger lui rapporte
 * aussi des Points Combat, d'autant plus que l'arène est renommée.
 */

/** Pokémon d'une équipe d'arène, avec l'attaque choisie (null = la meilleure de ses types). */
export type ArenaFighter = TeamMember & { move: DungeonMove | null };

// --- Équipes --------------------------------------------------------------------------------------

/**
 * Contrôle une équipe d'arène (celle du champion comme celle du challenger) ; liste vide = équipe
 * acceptée. Aucune règle de région ni de niveau : tous les Pokémon du joueur sont admis.
 */
export function checkArenaTeam(
  ctx: GameContext,
  team: readonly (TeamMember & { move?: DungeonMove | null })[],
): BattleError[] {
  const errors: BattleError[] = [];
  const { maxTeamSize } = ctx.balance.arenas;
  if (team.length === 0) errors.push({ code: 'TEAM_EMPTY' });
  if (team.length > maxTeamSize) errors.push({ code: 'TEAM_TOO_LARGE', max: maxTeamSize });
  if (new Set(team.map((m) => m.id)).size !== team.length)
    errors.push({ code: 'DUPLICATE_MEMBER' });
  if (megaCount(team) > MAX_MEGAS_PER_TEAM) {
    errors.push({ code: 'TOO_MANY_MEGAS', max: MAX_MEGAS_PER_TEAM });
  }
  if (hasInvalidMove(ctx, team)) errors.push({ code: 'INVALID_MOVE' });
  return errors;
}

/** Temps imparti d'un combat contre une arène de `size` Pokémon, en secondes. */
export function arenaTimeLimitSeconds(settings: ArenaSettings, size: number): number {
  return settings.baseTimeSeconds + settings.timePerPokemonSeconds * size;
}

/**
 * Mise en place d'un combat d'arène : l'équipe du challenger contre celle du champion, dans
 * l'ordre qu'il a choisi, avec leurs attaques, objets tenus et talents. Aucune météo de lieu :
 * seul un talent peut en imposer une.
 */
export function buildArenaSetup(
  ctx: GameContext,
  champion: readonly (PokemonInstance & { move: DungeonMove | null })[],
  challenger: readonly (PokemonInstance & { move: DungeonMove | null })[],
  seed: number,
  hour: number | null,
): DungeonSetup {
  return buildCombatSetup(
    ctx,
    {
      activity: 'battle',
      enemies: playerFighters(ctx, champion),
      enemyHolders: champion,
      timeLimitMs: arenaTimeLimitSeconds(ctx.balance.arenas, champion.length) * 1000,
      weather: null,
    },
    challenger,
    seed,
    hour,
  );
}

// --- Renommées et Points Combat -------------------------------------------------------------------

/** Chance de gagner d'une renommée `mine` contre une renommée `theirs` (formule Elo, de 0 à 1). */
export function renownWinChance(mine: number, theirs: number): number {
  return 1 / (1 + 10 ** ((theirs - mine) / 400));
}

/** Ce que chaque issue d'un combat d'arène ferait gagner ou perdre. */
export interface ArenaStakes {
  /** Le challenger gagne : renommée de dresseur gagnée, renommée de champion perdue, PC gagnés. */
  win: { renown: number; battlePoints: number };
  /** Le challenger perd (ou fuit) : renommée de dresseur perdue = renommée de champion gagnée. */
  loss: { renown: number };
}

/**
 * Enjeux d'un combat : le vainqueur gagne `renownK × (1 − sa chance de gagner)`, le vaincu perd
 * autant (au moins 1 point chacun). Les Points Combat d'une victoire vont de 0 à 2 fois
 * `battlePoints` : un challenger bien plus renommé que l'arène n'en gagne presque pas.
 */
export function arenaStakes(
  settings: ArenaSettings,
  challengerRenown: number,
  championRenown: number,
): ArenaStakes {
  const chance = renownWinChance(challengerRenown, championRenown);
  return {
    win: {
      renown: Math.max(1, Math.round(settings.renownK * (1 - chance))),
      battlePoints: Math.round(settings.battlePoints * 2 * (1 - chance)),
    },
    loss: { renown: Math.max(1, Math.round(settings.renownK * chance)) },
  };
}

/** Renommée après un gain ou une perte : jamais sous 0. */
export function applyRenown(renown: number, delta: number): number {
  return Math.max(0, renown + delta);
}

/** Disponibilité d'une arène pour un challenger. */
export type ArenaChallengeStatus =
  | { state: 'available' }
  /** Repos après son dernier combat d'arène, quelle que soit l'arène. */
  | { state: 'cooldown'; until: Date }
  /** Arène déjà affrontée récemment. */
  | { state: 'rested'; until: Date };

/**
 * Un challenger attend `cooldownMinutes` après la fin de son dernier combat d'arène, et
 * `sameArenaHours` après le début de son dernier combat contre cette arène (victoire ou défaite).
 */
export function arenaChallengeStatus(
  settings: ArenaSettings,
  lastEndedAt: Date | string | null,
  lastAgainstArenaAt: Date | string | null,
  now: Date | number,
): ArenaChallengeStatus {
  const at = new Date(now).getTime();
  if (lastAgainstArenaAt) {
    const until = new Date(
      new Date(lastAgainstArenaAt).getTime() + settings.sameArenaHours * 3_600_000,
    );
    if (until.getTime() > at) return { state: 'rested', until };
  }
  if (lastEndedAt) {
    const until = new Date(new Date(lastEndedAt).getTime() + settings.cooldownMinutes * 60_000);
    if (until.getTime() > at) return { state: 'cooldown', until };
  }
  return { state: 'available' };
}

// --- Résultat -------------------------------------------------------------------------------------

/** Ce qu'un combat d'arène terminé fait au challenger (les renommées sont réglées à part). */
export interface ArenaBattleResult {
  outcome: DungeonOutcome;
  /** Fin du combat, en millisecondes depuis le départ. */
  endedAtMs: number;
  /** Pokémon du champion vaincus. */
  defeated: number;
  xpPerMember: number;
  team: TeamMemberResult[];
  /** Pokémon du challenger mis K.O., indisponibles jusqu'à leurs soins au Centre Pokémon. */
  knockedOut: string[];
}

/** Ce qu'il faut pour résoudre un combat d'arène terminé. */
export interface ArenaBattleInput {
  setup: DungeonSetup;
  commands: readonly DungeonCommand[];
  fledAtMs: number | null;
  /** Équipe actuelle du challenger (même ordre que `setup.team`), pour l'XP et le bonheur. */
  team: readonly TeamMember[];
  bonuses?: PlayerBonuses;
}

/**
 * Résultat d'un combat d'arène pour le challenger : XP des Pokémon du champion vaincus (rien en
 * cas de fuite), bonheur, K.O. Ni argent ni butin : la victoire se paie en renommée et en PC.
 */
export function resolveArenaBattle(ctx: GameContext, input: ArenaBattleInput): ArenaBattleResult {
  const { setup } = input;
  const rules = ctx.balance.battles;
  const { state } = simulateDungeon(setup, input.commands, input.fledAtMs, setup.timeLimitMs);
  const outcome = state.outcome ?? 'timeout';
  const win = outcome === 'win';
  const fled = outcome === 'fled';
  const env = {
    activity: 'battle' as const,
    team: input.team,
    opponentTypes: [...new Set(setup.enemies.flatMap((e) => e.types))],
    hour: setup.hour,
  };
  const bonuses = abilityBonuses(ctx, env, input.bonuses ?? NO_BONUSES);
  const baseXp = defeatedXp(ctx, setup.enemies.slice(0, state.defeated));
  const xpPerMember = fled ? 0 : Math.floor(baseXp * rules.xpMultiplier * bonuses.xp);
  const happiness = abilityHappiness(
    ctx,
    env,
    fled ? 0 : win ? rules.happinessOnWin : rules.happinessOnLoss,
  );
  return {
    outcome,
    endedAtMs: state.endedAtMs ?? setup.timeLimitMs,
    defeated: state.defeated,
    xpPerMember,
    team: applyTeamXp(ctx, input.team, xpPerMember, happiness, bonuses),
    knockedOut: input.team.filter((_, i) => state.hp[i] === 0).map((m) => m.id),
  };
}
