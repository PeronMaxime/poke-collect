import { STAT_NAMES } from '@poke/data';
import type { StatName, Stats } from '@poke/data';
import type { ItemEffect } from '@poke/content';
import type { GameContext } from './context';
import { heldHappinessGain } from './held-items';
import { MAX_IV, MAX_LEVEL, xpForLevel } from './pokemon';
import type { Rng } from './rng';
import type { PokemonInstance } from './pokemon';

/**
 * Objets utilisés sur un Pokémon (docs/plans/PLAN.md, section 2.7) : Capsules (IV à 31), Aromates (nature
 * effective), Pilule et Patch Talent (talent), Baie Grena (bonheur), Super Bonbon (niveau). L'objet
 * est consommé.
 */

type PokemonItemEffect = Extract<
  ItemEffect,
  { type: 'ivCap' | 'mint' | 'abilityChange' | 'happiness' | 'levelUp' }
>;

const POKEMON_EFFECTS = new Set<ItemEffect['type']>([
  'ivCap',
  'mint',
  'abilityChange',
  'happiness',
  'levelUp',
]);

/** Bonheur maximal d'un Pokémon. */
export const MAX_HAPPINESS = 255;

/** Effet utilisable sur un Pokémon porté par l'objet (le premier). */
function pokemonItemEffect(ctx: GameContext, itemId: string): PokemonItemEffect | undefined {
  return ctx.item(itemId)?.effects.find((e): e is PokemonItemEffect => POKEMON_EFFECTS.has(e.type));
}

/** Pokémon visé : nature d'origine (avant Aromate) en plus de la nature effective. */
export interface ItemTarget extends Pick<
  PokemonInstance,
  'speciesId' | 'formId' | 'ivs' | 'nature' | 'ability' | 'happiness' | 'level' | 'xp' | 'heldItem'
> {
  originalNature: string;
}

/** Choix possibles pour un objet sur un Pokémon ; vides si l'objet serait sans effet. */
export interface ItemUseOptions {
  effect: PokemonItemEffect;
  /** Capsule d'Argent : statistiques dont l'IV n'est pas encore à 31. */
  stats: StatName[];
  /** Pilule / Patch Talent : talents possibles, l'un d'eux tiré au hasard. */
  abilities: string[];
  /** L'objet aurait un effet. */
  usable: boolean;
}

/**
 * Ce qu'un objet peut faire sur ce Pokémon ; `undefined` si l'objet ne s'utilise pas sur un
 * Pokémon.
 */
export function itemUseOptions(
  ctx: GameContext,
  target: ItemTarget,
  itemId: string,
): ItemUseOptions | undefined {
  const effect = pokemonItemEffect(ctx, itemId);
  if (!effect) return undefined;
  const species = ctx.species(target.speciesId, target.formId);
  const stats = STAT_NAMES.filter((s) => target.ivs[s] < MAX_IV);
  switch (effect.type) {
    case 'ivCap':
      return { effect, stats: effect.all ? [] : stats, abilities: [], usable: stats.length > 0 };
    case 'mint':
      return { effect, stats: [], abilities: [], usable: target.nature !== effect.nature };
    case 'abilityChange': {
      // Sans talent ou avec le talent caché, la Pilule donne un talent normal au hasard ; avec un
      // talent normal, l'autre. Le Patch donne le talent caché.
      const all = species?.abilities ?? [];
      const names = [
        ...new Set(
          all
            .filter((a) => a.isHidden === effect.hidden && a.name !== target.ability)
            .map((a) => a.name),
        ),
      ];
      return { effect, stats: [], abilities: names, usable: names.length > 0 };
    }
    case 'happiness':
      return { effect, stats: [], abilities: [], usable: target.happiness < MAX_HAPPINESS };
    case 'levelUp':
      return { effect, stats: [], abilities: [], usable: !!species && target.level < MAX_LEVEL };
  }
}

/** Choix du joueur quand l'objet en demande un (la statistique d'une Capsule). */
export interface ItemUseChoice {
  stat?: StatName;
}

/** Modifications à appliquer au Pokémon. */
export interface PokemonPatch {
  ivs?: Stats;
  /** Nature effective ; null = retour à la nature d'origine. */
  natureOverride?: string | null;
  ability?: string;
  happiness?: number;
  level?: number;
  xp?: number;
}

/** Refus d'utiliser un objet sur un Pokémon. */
export type ItemUseError = 'NOT_USABLE_ON_POKEMON' | 'NO_EFFECT' | 'CHOICE_REQUIRED';

/**
 * Calcule ce qu'un objet change à un Pokémon, sans rien écrire. `rng` ne sert qu'au tirage du
 * talent (Pilule, Patch).
 */
export function applyItemToPokemon(
  ctx: GameContext,
  target: ItemTarget,
  itemId: string,
  choice: ItemUseChoice,
  rng: Rng,
): { patch: PokemonPatch } | { error: ItemUseError } {
  const options = itemUseOptions(ctx, target, itemId);
  if (!options) return { error: 'NOT_USABLE_ON_POKEMON' };
  if (!options.usable) return { error: 'NO_EFFECT' };
  const { effect } = options;
  switch (effect.type) {
    case 'ivCap': {
      const stats = effect.all ? STAT_NAMES : choice.stat ? [choice.stat] : [];
      if (stats.length === 0) return { error: 'CHOICE_REQUIRED' };
      if (!effect.all && !options.stats.includes(choice.stat!)) return { error: 'NO_EFFECT' };
      const ivs = { ...target.ivs };
      for (const s of stats) ivs[s] = MAX_IV;
      return { patch: { ivs } };
    }
    case 'mint':
      return {
        patch: { natureOverride: effect.nature === target.originalNature ? null : effect.nature },
      };
    case 'abilityChange':
      return { patch: { ability: options.abilities[rng.int(0, options.abilities.length - 1)]! } };
    case 'happiness':
      return {
        // Grelot Zen : le gain de la baie est multiplié aussi.
        patch: {
          happiness: Math.min(
            MAX_HAPPINESS,
            target.happiness + heldHappinessGain(ctx, target, effect.amount),
          ),
        },
      };
    case 'levelUp': {
      // Comme dans les jeux : l'XP passe au début du nouveau niveau.
      const level = Math.min(MAX_LEVEL, target.level + effect.levels);
      const { growthRate } = ctx.species(target.speciesId, target.formId)!;
      return { patch: { level, xp: Math.max(target.xp, xpForLevel(growthRate, level)) } };
    }
  }
}
