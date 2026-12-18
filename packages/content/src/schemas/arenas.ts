import { z } from 'zod';

/**
 * Arènes des joueurs : chaque joueur peut tenir une arène (une équipe de ses Pokémon, réservés
 * tant qu'ils la défendent) que les autres affrontent contre l'ordinateur. Deux renommées, à la
 * façon d'un classement Elo : celle du champion (défendre son arène) et celle du dresseur
 * (défier les arènes des autres) ; le challenger vainqueur gagne aussi des Points Combat.
 */

export const arenaSettingsSchema = z.object({
  /** Pokémon au plus dans l'équipe d'une arène (et dans celle du challenger). */
  maxTeamSize: z.int().min(1).max(6),
  /** Renommée de départ, dans les deux jauges. */
  startingRenown: z.int().min(0).max(100_000),
  /**
   * Renommée en jeu à chaque combat (coefficient K d'un classement Elo) : le vainqueur gagne
   * K × (1 − chance qu'il avait de gagner), le vaincu perd autant.
   */
  renownK: z.int().min(1).max(1000),
  /**
   * Points Combat d'une victoire contre une arène de même renommée que sa renommée de dresseur ;
   * de 0 à 2 fois cette valeur selon l'écart (une arène faible rapporte peu).
   */
  battlePoints: z.int().min(0).max(100_000),
  /** Délai entre deux combats d'arène d'un challenger, toutes arènes confondues. */
  cooldownMinutes: z.int().min(0).max(10_080),
  /** Délai avant de défier de nouveau la même arène. */
  sameArenaHours: z.int().min(0).max(720),
  /** Temps imparti d'un combat : de base, plus tant par Pokémon de l'arène. */
  baseTimeSeconds: z.int().min(10).max(3600),
  timePerPokemonSeconds: z.int().min(0).max(600),
});

export type ArenaSettings = z.infer<typeof arenaSettingsSchema>;

export const DEFAULT_ARENA_SETTINGS: ArenaSettings = {
  maxTeamSize: 6,
  startingRenown: 1000,
  renownK: 20,
  battlePoints: 20,
  cooldownMinutes: 30,
  sameArenaHours: 24,
  baseTimeSeconds: 60,
  timePerPokemonSeconds: 30,
};
