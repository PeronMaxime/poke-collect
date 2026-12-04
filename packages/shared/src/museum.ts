import { z } from 'zod';
import { slugSchema } from '@poke/content';

/**
 * Musée : objets exposés (un exemplaire de chacun, pour toujours). Les pages remplies sont des
 * récompenses réclamées (`museum`), lues avec la progression.
 */

export interface MuseumResponse {
  /** Objets exposés au Musée. */
  depositedItemIds: string[];
}

/** Dépôt d'un exemplaire d'un objet du sac au Musée. */
export const depositMuseumItemInputSchema = z.object({ itemId: slugSchema });

export type DepositMuseumItemInput = z.infer<typeof depositMuseumItemInputSchema>;

export interface DepositMuseumItemResponse {
  itemId: string;
  /** Page que ce dépôt vient de remplir (catégorie) ; null si elle n'est pas encore remplie. */
  completedPage: string | null;
}
