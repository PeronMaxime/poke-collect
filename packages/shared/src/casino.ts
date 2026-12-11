import { z } from 'zod';
import { slugSchema } from '@poke/content';
import type { SlotSpin } from '@poke/game-core';
import type { PokemonDto } from './pokemon';

/**
 * Casino : jetons du joueur, achat de jetons, parties de machine à sous et lots échangés. Les
 * réglages (prix, mises, gains, lots) viennent du contenu (`balance.casino`).
 */

export interface CasinoResponse {
  coins: number;
  /** Poké Dollars du joueur, pour acheter des jetons. */
  currency: number;
  /** Jetons de bienvenue à récupérer (une seule fois) ; 0 une fois récupérés. */
  welcomeCoins: number;
  /** Lots proposés au joueur (`balance.casino.prizes` dont la condition est remplie). */
  prizeIds: string[];
}

/** Achat de jetons, payés en Poké Dollars. */
export const buyCoinsInputSchema = z.object({ quantity: z.int().min(1).max(100_000) });

export type BuyCoinsInput = z.infer<typeof buyCoinsInputSchema>;

export interface BuyCoinsResponse {
  quantity: number;
  totalPrice: number;
  coins: number;
  currency: number;
}

/** Une partie : la mise, l'une de celles du contenu. */
export const spinInputSchema = z.object({ bet: z.int().min(1).max(10_000) });

export type SpinInput = z.infer<typeof spinInputSchema>;

/** Une partie : grille, lignes gagnantes et gain (`won`) ; la mise est déjà retirée de `coins`. */
export interface SpinResponse extends SlotSpin {
  bet: number;
  coins: number;
}

/** Échange d'un lot contre des jetons. */
export const claimPrizeInputSchema = z.object({ prizeId: slugSchema });

export type ClaimPrizeInput = z.infer<typeof claimPrizeInputSchema>;

export interface ClaimPrizeResponse {
  prizeId: string;
  coins: number;
  /** Objets reçus (lot d'objets) ; null pour un Pokémon. */
  item: { itemId: string; quantity: number } | null;
  /** Pokémon reçu, arrivé au PC (lot de Pokémon) ; null pour des objets. */
  pokemon: PokemonDto | null;
  newSpeciesIds: number[];
  newFormIds: number[];
}
