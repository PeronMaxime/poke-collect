import { z } from 'zod';

/**
 * Objets tenus à bonus (effet `heldBonus`) : leurs niveaux et le prix de chaque amélioration.
 * L'objet trouvé est au niveau 1 ; l'améliorer consomme des exemplaires identiques au niveau 1,
 * pris dans le Sac.
 */

export const heldItemSettingsSchema = z.object({
  /**
   * Exemplaires consommés par amélioration, dans l'ordre : le premier fait passer du niveau 1 au
   * niveau 2. Niveau maximal = nombre d'améliorations + 1 (aucune = objet au niveau 1 seulement).
   */
  upgradeCosts: z.array(z.int().min(1).max(999)).max(19),
});

export type HeldItemSettings = z.infer<typeof heldItemSettingsSchema>;

/** Cinq niveaux, 20 exemplaires en tout pour le niveau maximal (1 + 2 + 4 + 5 + 8). */
export const DEFAULT_HELD_ITEM_SETTINGS: HeldItemSettings = { upgradeCosts: [2, 4, 5, 8] };
