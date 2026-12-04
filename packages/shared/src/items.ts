import { z } from 'zod';
import { slugSchema } from '@poke/content';
import { STAT_NAMES } from '@poke/data';
import type { StatName } from '@poke/data';
import type { PokemonDto } from './pokemon';

/**
 * Objets utilisés sur un Pokémon (Capsules, Aromates, Pilule et Patch Talent), Méga-Évolution et
 * objets tenus à bonus.
 */

export const useItemInputSchema = z.object({
  itemId: slugSchema,
  /** Capsule d'Argent : statistique à monter à 31. */
  stat: z.enum(STAT_NAMES as [StatName, ...StatName[]]).optional(),
});

export type UseItemInput = z.infer<typeof useItemInputSchema>;

/** Méga-Évolution : Méga-Gemme du sac donnée à tenir au Pokémon. */
export const megaEvolveInputSchema = z.object({ itemId: slugSchema });

export type MegaEvolveInput = z.infer<typeof megaEvolveInputSchema>;

/**
 * Objet tenu à bonus : l'objet du sac (niveau 1) ou un exemplaire amélioré, désigné par son niveau.
 */
export const heldItemInputSchema = z.object({
  itemId: slugSchema,
  level: z.int().min(1).max(20),
});

export type HeldItemInput = z.infer<typeof heldItemInputSchema>;

/** Objets tenus améliorés (niveau 2 et plus) qu'aucun Pokémon ne tient. */
export interface HeldItemStockDto {
  itemId: string;
  level: number;
  quantity: number;
}

/** Amélioration d'un objet tenu du sac : l'exemplaire obtenu, au niveau suivant. */
export interface UpgradeHeldItemResponse {
  itemId: string;
  level: number;
}

export interface UseItemResponse {
  pokemon: PokemonDto;
  itemId: string;
  /** Quantité restante dans le sac. */
  remaining: number;
}
