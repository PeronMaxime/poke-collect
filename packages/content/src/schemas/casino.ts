import { z } from 'zod';
import { slugSchema } from './common';
import { unlockConditionSchema } from './unlock';

/**
 * Casino : prix des jetons, jetons offerts à l'ouverture, machine à sous (mises, symboles, gains)
 * et lots échangés contre des jetons.
 */

/**
 * Symboles de la machine à sous, du plus rare au plus courant par défaut. Leur image est dans le
 * jeu ; leur fréquence et leur gain se règlent ici. `seven` est le jackpot.
 */
export const SLOT_SYMBOLS = ['seven', 'big-nugget', 'big-mushroom', 'great-ball', 'berry'] as const;

export type SlotSymbol = (typeof SLOT_SYMBOLS)[number];

/**
 * Réglage d'un symbole : `weight` = poids du tirage de chaque case (fréquence = poids / somme des
 * poids) ; `payout` = gain d'une ligne de trois de ce symbole, en multiple de la mise.
 */
export const slotSymbolSettingsSchema = z.object({
  weight: z.int().min(1).max(1000),
  payout: z.int().min(0).max(10_000),
});

export type SlotSymbolSettings = z.infer<typeof slotSymbolSettingsSchema>;

/** Ce qu'un lot donne : des objets, ou un Pokémon tiré comme un sauvage (chromatique possible). */
export const casinoRewardSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('item'), itemId: slugSchema, quantity: z.int().min(1).max(999) }),
  z.object({
    type: z.literal('pokemon'),
    speciesId: z.int().positive(),
    level: z.int().min(1).max(100),
  }),
]);

export type CasinoReward = z.infer<typeof casinoRewardSchema>;

/**
 * Lot de la boutique du casino, sans limite d'achat ; `coins` = prix en jetons. `unlock` : lot
 * proposé seulement une fois la condition remplie (ex. sa région débloquée) ; absent = toujours.
 */
export const casinoPrizeSchema = z.object({
  id: slugSchema,
  reward: casinoRewardSchema,
  coins: z.int().min(1).max(1_000_000),
  unlock: unlockConditionSchema.optional(),
});

export type CasinoPrize = z.infer<typeof casinoPrizeSchema>;

export const casinoSettingsSchema = z.object({
  /** Prix d'un jeton, en Poké Dollars. */
  coinPrice: z.int().min(1).max(100_000_000),
  /** Jetons offerts une seule fois, à la première visite une fois le casino débloqué. */
  welcomeCoins: z.int().min(0).max(100_000),
  /** Mises possibles, en jetons (chaque mise joue les cinq lignes). */
  bets: z
    .array(z.int().min(1).max(10_000))
    .min(1, 'Au moins une mise')
    .max(6)
    .refine((bets) => new Set(bets).size === bets.length, 'Mise en double'),
  /** Un réglage par symbole de `SLOT_SYMBOLS`. */
  symbols: z.object({
    seven: slotSymbolSettingsSchema,
    'big-nugget': slotSymbolSettingsSchema,
    'big-mushroom': slotSymbolSettingsSchema,
    'great-ball': slotSymbolSettingsSchema,
    berry: slotSymbolSettingsSchema,
  }),
  prizes: z
    .array(casinoPrizeSchema)
    .refine((list) => new Set(list.map((p) => p.id)).size === list.length, 'Identifiant en double'),
});

export type CasinoSettings = z.infer<typeof casinoSettingsSchema>;

/**
 * Réglages par défaut : 97 % des mises rendues en moyenne (voir `slotReturnRate`), jackpot sur une
 * ligne environ une partie sur 1 600. Pas de lot : ils citent des objets du contenu.
 */
export const DEFAULT_CASINO_SETTINGS: CasinoSettings = {
  coinPrice: 1000,
  welcomeCoins: 20,
  bets: [1, 5, 10],
  symbols: {
    seven: { weight: 1, payout: 150 },
    'big-nugget': { weight: 2, payout: 10 },
    'big-mushroom': { weight: 3, payout: 6 },
    'great-ball': { weight: 6, payout: 3 },
    berry: { weight: 8, payout: 1 },
  },
  prizes: [],
};
