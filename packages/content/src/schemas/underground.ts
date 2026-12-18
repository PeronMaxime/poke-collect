import { z } from 'zod';
import { slugSchema } from './common';
import { nameSchema } from './internal';
import { unlockConditionSchema } from './unlock';

/**
 * Souterrains : les Pokémon d'un type donné (Sol) creusent dans une galerie unique pendant une
 * durée choisie au départ, en descendant de palier en palier ; chaque coup de pioche tire dans la
 * zone où ils se trouvent. Un palier peut avoir plusieurs zones : le joueur en choisit une par
 * palier au départ (son parcours).
 */

/**
 * Butin supplémentaire d'une zone des souterrains : sa table s'ajoute à celle de la zone (un tirage
 * de plus par coup de pioche) quand sa condition est remplie au départ de la fouille. Sert aux objets
 * d'une région qui ne doivent pas sortir avant elle : les fossiles d'Unys, une fois Unys débloquée.
 * `id` : unique parmi les zones et les butins supplémentaires (enregistré avec la fouille).
 */
export const undergroundExtraLootSchema = z.object({
  id: slugSchema,
  lootTableId: slugSchema,
  unlock: unlockConditionSchema,
});

export type UndergroundExtraLoot = z.infer<typeof undergroundExtraLootSchema>;

/**
 * Zone des souterrains, sur son palier (`level` : 1 = le premier traversé) : les Pokémon y
 * arrivent après `minMinutes` de fouille (0 = dès le départ ; la même pour toutes les zones d'un
 * palier) et y restent jusqu'au palier suivant. Chaque coup de pioche donné dans la zone tire dans
 * sa table. Un palier à plusieurs zones en fait choisir une au départ ; la première de la liste est
 * celle par défaut. `unlock` : condition pour que la zone soit ouverte au joueur, évaluée au
 * départ ; absente = toujours ouverte. Fermée, elle ne se choisit pas, sauf la zone par défaut de
 * son palier, qui ne rapporte alors rien. `extraLoot` : butins supplémentaires à condition.
 */
export const undergroundTierSchema = z.object({
  id: slugSchema,
  name: nameSchema,
  level: z.int().min(1).max(20),
  minMinutes: z.int().min(0).max(10_080),
  lootTableId: slugSchema,
  unlock: unlockConditionSchema.optional(),
  extraLoot: z.array(undergroundExtraLootSchema).optional(),
});

export type UndergroundTier = z.infer<typeof undergroundTierSchema>;

export const undergroundSettingsSchema = z
  .object({
    /** Pokémon envoyés au plus dans la galerie. */
    maxTeamSize: z.int().min(1).max(6),
    /** Type que chaque Pokémon envoyé doit avoir (forme comprise). */
    requiredType: z.string().min(1),
    /** Durée d'une fouille, choisie au départ entre ces bornes (minutes). */
    minMinutes: z.int().min(1).max(10_080),
    maxMinutes: z.int().min(1).max(10_080),
    /** Un coup de pioche par Pokémon toutes les N minutes de fouille. */
    digMinutes: z.number().positive(),
    /** Zones, de préférence dans l'ordre des paliers (la première d'un palier : par défaut). */
    tiers: z
      .array(undergroundTierSchema)
      .refine((list) => {
        const ids = list.flatMap((t) => [t.id, ...(t.extraLoot ?? []).map((e) => e.id)]);
        return new Set(ids).size === ids.length;
      }, 'Zone ou butin supplémentaire en double')
      .refine(
        (list) =>
          list.every((a) =>
            list.every((b) => a.level !== b.level || a.minMinutes === b.minMinutes),
          ),
        'Les zones d’un même palier ont la même durée d’entrée',
      )
      .refine(
        (list) =>
          list.every((a) => list.every((b) => a.level >= b.level || a.minMinutes < b.minMinutes)),
        'Un palier plus profond commence plus tard',
      ),
  })
  .refine((s) => s.maxMinutes >= s.minMinutes, {
    message: 'La durée maximale doit être au moins la durée minimale',
    path: ['maxMinutes'],
  });

export type UndergroundSettings = z.infer<typeof undergroundSettingsSchema>;

/** Réglages des anciens contenus, sans souterrains : aucun palier (rien à trouver). */
export const DEFAULT_UNDERGROUND_SETTINGS: UndergroundSettings = {
  maxTeamSize: 3,
  requiredType: 'ground',
  minMinutes: 60,
  maxMinutes: 1440,
  digMinutes: 60,
  tiers: [],
};
