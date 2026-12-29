import { BATTLE_FORM_RULES } from '@poke/content';
import type { BattleFormRule, BattleFormTrigger, Weather } from '@poke/content';
import { getForm, getSpecies, speciesForms } from '@poke/data';
import type { Stats } from '@poke/data';
import type { GameContext } from '../context';
import { computeStats } from '../pokemon';
import type { PokemonInstance } from '../pokemon';
import { bestCategory } from './moves';
import type { MoveCategory } from './moves';
import type { DungeonFighter } from './types';

/**
 * Formes de combat : certains Pokémon changent de forme pendant un combat (Morphéo et Ceriflor
 * selon la météo, Darumacho en Mode Transe sous la moitié de ses PV, Meloetta en attaquant, Exagide
 * avec Déclic Tactique : Assaut après une attaque reçue, Parade après une attaque lancée). La forme prend ses propres types et statistiques ; un Pokémon du joueur qui l'a prise au moins une
 * fois l'ajoute à ses formes capturées (collections des formes de combat). Les règles (quel
 * Pokémon, quelle condition) sont dans `@poke/content` (`BATTLE_FORM_RULES`).
 */

/** Une forme de combat telle que le combattant la prend : types, statistiques, attaque. */
export interface BattleFormVariant {
  formId: number;
  types: string[];
  /** Statistiques de la forme, objet tenu et talents compris (comme `DungeonFighter.stats`). */
  stats: Stats;
  /** Statistiques sans ses talents (Gaz Inhibiteur) ; absent = `stats`. */
  baseStats?: Stats;
  /** Type de l'attaque dans cette forme (Choc Psy de Meloetta devient Combat en Danse). */
  attackType: string | null;
  /** Catégorie de l'attaque : celle de la meilleure statistique offensive de la forme. */
  category: MoveCategory;
  /** Météo qui fait prendre cette forme (déclencheur `weather`). */
  weather?: Weather;
}

/** Formes de combat d'un combattant, figées au départ du combat. */
export interface BattleForms {
  trigger: BattleFormTrigger;
  /** Talent nécessaire (nom PokéAPI : Mode Transe) ; absent = aucun. */
  ability?: string;
  /** Chance de changer de forme après chaque attaque (déclencheur `attack`). */
  chance?: number;
  variants: BattleFormVariant[];
}

/** Règle de la forme de départ d'un Pokémon, ou undefined s'il ne change pas de forme en combat. */
function ruleOf(speciesId: number, formId: number | null): BattleFormRule | undefined {
  const name = formId != null ? getForm(formId)?.name : getSpecies(speciesId)?.name;
  return name ? BATTLE_FORM_RULES[name] : undefined;
}

/** Le Pokémon (espèce et forme de départ) peut-il changer de forme en combat ? */
export function hasBattleForms(speciesId: number, formId: number | null | undefined): boolean {
  return ruleOf(speciesId, formId ?? null) !== undefined;
}

/** Comment un Pokémon prend une forme de combat (fiches du Pokédex et du Wiki). */
export interface BattleFormCondition {
  /** Forme de départ (null = forme par défaut de l'espèce). */
  fromFormId: number | null;
  trigger: BattleFormTrigger;
  weather?: Weather;
  ability?: string;
  chance?: number;
}

/** Condition pour prendre une forme de combat, ou undefined si ce n'en est pas une qu'on peut prendre. */
export function battleFormCondition(formId: number): BattleFormCondition | undefined {
  const form = getForm(formId);
  if (!form) return undefined;
  for (const [from, rule] of Object.entries(BATTLE_FORM_RULES)) {
    const target = rule.forms.find((f) => f.name === form.name);
    if (!target) continue;
    const fromFormId = speciesForms(form.speciesId).find((f) => f.name === from)?.id ?? null;
    return {
      fromFormId,
      trigger: rule.trigger,
      ...(target.weather && { weather: target.weather }),
      ...(rule.ability && { ability: rule.ability }),
      ...(rule.chance !== undefined && { chance: rule.chance }),
    };
  }
  return undefined;
}

/**
 * Type de l'attaque dans une autre forme : gardé s'il est l'un de ses types, sinon le type de même
 * rang (Psy → Combat chez Meloetta, Normal → Feu chez Morphéo Solaire). Null (adversaire) reste null.
 */
function attackTypeIn(
  attackType: string | null,
  fromTypes: readonly string[],
  toTypes: readonly string[],
): string | null {
  if (attackType === null || toTypes.includes(attackType)) return attackType;
  return toTypes[fromTypes.indexOf(attackType)] ?? toTypes[0] ?? attackType;
}

/**
 * Combattant avec ses formes de combat (statistiques de la forme au même niveau, IV et nature). À
 * appliquer juste après `fighter`, avant l'objet tenu et les talents, qui modifient ensuite les
 * statistiques de chaque forme comme les siennes. La catégorie d'attaque suit la meilleure
 * statistique offensive de la forme, sauf si elles sont les mêmes (Morphéo, Ceriflor).
 */
export function withBattleForms(
  ctx: GameContext,
  f: DungeonFighter,
  pokemon: Pick<PokemonInstance, 'level' | 'ivs' | 'nature'>,
): DungeonFighter {
  const rule = ruleOf(f.speciesId, f.formId);
  if (!rule) return f;
  const forms = speciesForms(f.speciesId);
  const variants = rule.forms.flatMap(({ name, weather }): BattleFormVariant[] => {
    const formId = forms.find((form) => form.name === name)?.id;
    const species = formId !== undefined ? ctx.species(f.speciesId, formId) : undefined;
    if (formId === undefined || !species) return [];
    const stats = computeStats(species, pokemon);
    const sameOffense =
      stats.attack === f.stats.attack && stats['special-attack'] === f.stats['special-attack'];
    return [
      {
        formId,
        types: [...species.types],
        stats,
        attackType: attackTypeIn(f.attackType, f.types, species.types),
        category: sameOffense ? f.category : bestCategory(stats),
        ...(weather && { weather }),
      },
    ];
  });
  if (variants.length === 0) return f;
  return {
    ...f,
    battleForms: {
      trigger: rule.trigger,
      ...(rule.ability && { ability: rule.ability }),
      ...(rule.chance !== undefined && { chance: rule.chance }),
      variants,
    },
  };
}

/**
 * Applique une modification de statistiques (objet tenu, talents, renfort d'un légendaire) aux
 * formes de combat d'un combattant, comme à ses propres statistiques. `keepBase` : garde les
 * statistiques d'avant dans `baseStats` (talents, pour le Gaz Inhibiteur).
 */
export function mapBattleFormStats(
  forms: BattleForms | undefined,
  map: (stats: Stats) => Stats,
  keepBase = false,
): BattleForms | undefined {
  if (!forms) return undefined;
  return {
    ...forms,
    variants: forms.variants.map((v) => ({
      ...v,
      stats: map(v.stats),
      ...(keepBase && { baseStats: v.stats }),
    })),
  };
}

/**
 * Le combattant dans une forme : `form` 0 = sa forme de départ, n = `battleForms.variants[n - 1]`.
 * PV max inchangés (les formes de combat ont les mêmes PV de base).
 */
export function inBattleForm(f: DungeonFighter, form: number): DungeonFighter {
  const v = form > 0 ? f.battleForms?.variants[form - 1] : undefined;
  if (!v) return f;
  const { baseStats: _, ...rest } = f;
  return {
    ...rest,
    formId: v.formId,
    types: v.types,
    stats: v.stats,
    attackType: v.attackType,
    category: v.category,
    ...(v.baseStats && { baseStats: v.baseStats }),
  };
}
