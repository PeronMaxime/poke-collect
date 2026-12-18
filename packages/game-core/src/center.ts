import { durationWithAbility } from './abilities';
import type { AbilityEnv, AbilityHolder } from './abilities';
import type { GameContext } from './context';
import { earnedBadges } from './progress';
import type { PlayerProgress } from './progress';

/**
 * Centre Pokémon : un Pokémon mis K.O. en combat reste K.O. jusqu'à ce qu'on l'y dépose ; il est
 * alors en soins pendant `balance.center.healMinutes` (talents compris), puis de nouveau libre.
 * Tant que le joueur n'a aucun badge, les soins ne durent que `beginnerHealMinutes` : un débutant
 * qui perd avec son seul Pokémon n'est pas bloqué une demi-heure.
 */

/** Un Pokémon en soins reste inutilisable jusqu'à `healUntil` (évaluation paresseuse). */
export function isHealing(healUntil: Date | string | null, now: Date | number): boolean {
  if (healUntil === null) return false;
  return new Date(healUntil).getTime() > new Date(now).getTime();
}

/**
 * Durée des soins avant talents, en minutes : courte (`beginnerHealMinutes`) tant que le joueur
 * n'a gagné aucun badge, quelle que soit la région, puis `healMinutes`.
 */
export function baseHealMinutes(
  ctx: GameContext,
  progress: Pick<PlayerProgress, 'defeatedTrainerIds'>,
): number {
  const { healMinutes, beginnerHealMinutes } = ctx.balance.center;
  return earnedBadges(ctx, progress).length === 0 ? beginnerHealMinutes : healMinutes;
}

/**
 * Durée des soins d'un Pokémon, en minutes : base selon l'avancée du joueur (`baseHealMinutes`),
 * puis talent du soigné (Médic Nature…) et de l'assistant du Centre (Cœur Soin…).
 */
export function healMinutes(
  ctx: GameContext,
  progress: Pick<PlayerProgress, 'defeatedTrainerIds'>,
  patient: AbilityHolder,
  helper: AbilityHolder | null | undefined,
): number {
  const env: AbilityEnv = { activity: 'center', team: helper ? [patient, helper] : [patient] };
  return durationWithAbility(ctx, env, 'koDuration', baseHealMinutes(ctx, progress), 0);
}
