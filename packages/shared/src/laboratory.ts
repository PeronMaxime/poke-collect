import { z } from 'zod';
import { slugSchema } from '@poke/content';
import type { PokemonDto } from './pokemon';

/**
 * Laboratoire : fossiles à restaurer.
 */

export const depositFossilInputSchema = z.object({ itemId: slugSchema });

export type DepositFossilInput = z.infer<typeof depositFossilInputSchema>;

/** Fossile en cours de restauration au Laboratoire. */
export interface FossilRevivalDto {
  id: string;
  itemId: string;
  speciesId: number;
  formId: number | null;
  /** Place du Laboratoire. */
  slotIndex: number;
  startedAt: string;
  readyAt: string;
}

export interface LaboratoryResponse {
  /** Fossiles restaurables en même temps. */
  slots: number;
  serverTime: string;
  revivals: FossilRevivalDto[];
}

export interface ReviveFossilsResponse {
  revived: PokemonDto[];
  /** Espèces obtenues pour la première fois. */
  newSpeciesIds: number[];
  /** Formes (régionales, Méga…) obtenues pour la première fois. */
  newFormIds: number[];
}
