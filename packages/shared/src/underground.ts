import { z } from 'zod';
import type { ItemStack } from '@poke/content';
import type { DigBonuses } from '@poke/game-core';

/**
 * Souterrains : fouilles des Pokémon Sol dans la galerie (une seule, donc une fouille au plus).
 */

export const startDigInputSchema = z.object({
  pokemonIds: z.array(z.uuid()).min(1).max(6),
  /** Durée choisie, entre les bornes réglées (vérifiées par le serveur). */
  minutes: z.int().min(1).max(10_080),
  /**
   * Parcours : une zone par palier (zones ouvertes au joueur ou par défaut : vérifié par le
   * serveur) ; un palier absent prend sa zone par défaut.
   */
  route: z.array(z.string().min(1).max(64)).max(20).optional(),
});

export type StartDigInput = z.infer<typeof startDigInputSchema>;

/** Fouille en cours (ou terminée, pas encore réclamée). */
export interface UndergroundDigDto {
  id: string;
  pokemonIds: string[];
  minutes: number;
  /** Paliers ouverts au départ. */
  tierIds: string[];
  /** Parcours choisi au départ : une zone par palier (vide : les zones par défaut). */
  route: string[];
  /** Bonus des talents figés au départ (cadence de chacun, descente, fouille gardée au rappel). */
  bonuses: DigBonuses;
  startedAt: string;
  endsAt: string;
}

export interface UndergroundResponse {
  /** Paliers ouverts au joueur aujourd'hui (pour l'aperçu d'une nouvelle fouille). */
  openTierIds: string[];
  serverTime: string;
  /** La fouille en cours ou à réclamer (aucune : galerie libre). */
  dig: UndergroundDigDto | null;
}

/**
 * Fouille rappelée avant la fin. `loot` : ce qu'elle avait trouvé, versé au sac si un talent de
 * l'équipe garde la fouille au rappel (Roc Solide), sinon vide.
 */
export interface RecallDigResponse {
  dig: UndergroundDigDto;
  loot: ItemStack[];
}

export interface ClaimDigsResponse {
  /** Fouilles réclamées. */
  digs: number;
  /** Objets rapportés, toutes fouilles confondues. */
  loot: ItemStack[];
}
