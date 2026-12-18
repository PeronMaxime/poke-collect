import type { HeldBonusKind, ItemEffect } from '@poke/content';
import { species as allSpecies, speciesForms } from '@poke/data';
import type { PokemonForm, Stats } from '@poke/data';
import { effectiveAbility } from './abilities/env';
import type { GameContext } from './context';
import { mapBattleFormStats } from './dungeon/forms';
import type { DamageModifier, DungeonFighter } from './dungeon/types';
import type { PokemonInstance } from './pokemon';

/**
 * Objets tenus à bonus (effet `heldBonus`) : Charbon, Vive Griffe, Œuf Chance… Un Pokémon en tient
 * un, en plus d'une éventuelle Méga-Gemme. L'objet trouvé est au niveau 1 ; l'améliorer consomme
 * des exemplaires identiques au niveau 1 (`balance.heldItems.upgradeCosts`). Le bonus croît d'une
 * part égale par niveau : `percent` de l'effet au niveau maximal.
 *
 * Bonus de combat (dégâts, Vitesse, critique, soin régulier des Restes) figés dans la mise en place
 * du combat ; XP, bonheur
 * et argent calculés au résultat, sur l'objet tenu à ce moment (le Pokémon, occupé, ne peut pas en
 * changer entre-temps).
 *
 * Une Plaque (effet `typeChange`) donne en plus son type au Pokémon dont le talent a la brique
 * `heldItemType` (Multi-Type) : il passe dans la forme de son espèce de ce type (Arceus Feu), qui
 * porte ses types, son attaque et son apparence partout dans le jeu.
 */

/** Objet tenu par un Pokémon et son niveau (1 au départ). */
export interface HeldItem {
  itemId: string;
  level: number;
}

type HeldBonusEffect = Extract<ItemEffect, { type: 'heldBonus' }>;

/** Niveau maximal d'un objet tenu : une amélioration par coût réglé, plus le niveau 1. */
export function heldItemMaxLevel(ctx: GameContext): number {
  return ctx.balance.heldItems.upgradeCosts.length + 1;
}

/**
 * Exemplaires au niveau 1 consommés pour passer du niveau `level` au suivant ; null au niveau
 * maximal (ou au-delà, si les coûts ont été raccourcis depuis).
 */
export function heldUpgradeCost(ctx: GameContext, level: number): number | null {
  return ctx.balance.heldItems.upgradeCosts[level - 1] ?? null;
}

/** Exemplaires au niveau 1 qu'il faut en tout pour obtenir un objet à ce niveau (1 au niveau 1). */
export function heldCopiesForLevel(ctx: GameContext, level: number): number {
  return 1 + ctx.balance.heldItems.upgradeCosts.slice(0, level - 1).reduce((a, b) => a + b, 0);
}

/** Effet d'objet tenu de l'objet, ou undefined s'il ne se tient pas pour un bonus. */
export function heldBonusEffect(ctx: GameContext, itemId: string): HeldBonusEffect | undefined {
  return ctx.itemEffect(itemId, 'heldBonus');
}

/**
 * Bonus de l'effet à ce niveau, en % (points de critique pour `critChance`) : une part égale par
 * niveau, le niveau étant ramené au maximal s'il le dépasse.
 */
export function heldBonusPercent(ctx: GameContext, effect: HeldBonusEffect, level: number): number {
  const max = heldItemMaxLevel(ctx);
  return (effect.percent * Math.min(Math.max(level, 0), max)) / max;
}

/** Bonus d'un objet tenu s'il est du genre demandé, sinon 0. */
function heldPercent(
  ctx: GameContext,
  held: HeldItem | null | undefined,
  kind: HeldBonusKind,
): number {
  if (!held) return 0;
  const effect = heldBonusEffect(ctx, held.itemId);
  return effect?.bonus === kind ? heldBonusPercent(ctx, effect, held.level) : 0;
}

/** XP gagnée par un Pokémon, augmentée par son Œuf Chance (arrondie à l'entier inférieur). */
export function heldXpGain(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'heldItem'>,
  xp: number,
): number {
  const percent = heldPercent(ctx, pokemon.heldItem, 'xp');
  return percent > 0 ? Math.floor(xp * (1 + percent / 100)) : xp;
}

/**
 * Variation de bonheur d'un Pokémon : un gain est multiplié par son Grelot Zen (arrondi), une perte
 * ne change pas.
 */
export function heldHappinessGain(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'heldItem'>,
  delta: number,
): number {
  if (delta <= 0) return delta;
  const percent = heldPercent(ctx, pokemon.heldItem, 'happiness');
  return percent > 0 ? Math.round(delta * (1 + percent / 100)) : delta;
}

/**
 * Multiplicateur de l'argent d'un combat : la meilleure Pièce Rune de l'équipe (elles ne se
 * cumulent pas) ; 1 sans Pièce Rune.
 */
export function heldMoneyMultiplier(
  ctx: GameContext,
  team: readonly Pick<PokemonInstance, 'heldItem'>[],
): number {
  const best = Math.max(0, ...team.map((m) => heldPercent(ctx, m.heldItem, 'money')));
  return 1 + best / 100;
}

/** Modificateur de dégâts que donne un bonus d'objet tenu, ou null pour un autre bonus. */
function heldDamageModifier(effect: HeldBonusEffect, percent: number): DamageModifier | null {
  switch (effect.bonus) {
    case 'typeDamage':
      return effect.attackType ? { dir: 'dealt', percent, attackTypes: [effect.attackType] } : null;
    case 'physicalDamage':
      return { dir: 'dealt', percent, category: 'physical' };
    case 'specialDamage':
      return { dir: 'dealt', percent, category: 'special' };
    case 'superEffectiveDamage':
      return { dir: 'dealt', percent, superEffective: true };
    default:
      return null;
  }
}

/**
 * Combattant avec son objet tenu : Vitesse augmentée dans ses statistiques (Vive Griffe), bonus de
 * dégâts, de critique et soin régulier (Restes) dans `held`. À appliquer avant les talents : un talent neutralisé (Gaz
 * Inhibiteur) ne retire pas le bonus de l'objet. Sans objet à bonus : le combattant inchangé.
 */
export function withHeldItem(
  ctx: GameContext,
  fighter: DungeonFighter,
  held: HeldItem | null | undefined,
): DungeonFighter {
  const effect = held ? heldBonusEffect(ctx, held.itemId) : undefined;
  if (!held || !effect) return fighter;
  const percent = heldBonusPercent(ctx, effect, held.level);
  const damage = heldDamageModifier(effect, percent);
  const faster = (stats: Stats): Stats =>
    effect.bonus === 'speed'
      ? { ...stats, speed: Math.max(1, Math.round(stats.speed * (1 + percent / 100))) }
      : stats;
  const battleForms = mapBattleFormStats(fighter.battleForms, faster);
  return {
    ...fighter,
    stats: faster(fighter.stats),
    ...(battleForms && { battleForms }),
    held: {
      itemId: held.itemId,
      level: held.level,
      ...(damage && { damage: [damage] }),
      ...(effect.bonus === 'critChance' && { critChance: percent / 100 }),
      ...(effect.bonus === 'hpRegen' &&
        effect.intervalSeconds && {
          regen: { fraction: percent / 100, everyMs: effect.intervalSeconds * 1000 },
        }),
    },
  };
}

/** Type que donne l'objet tenu (effet `typeChange` : Plaques), ou undefined. */
export function heldItemType(ctx: GameContext, itemId: string): string | undefined {
  return ctx.itemEffect(itemId, 'typeChange')?.pokemonType;
}

/**
 * Forme que prend en tenant cette Plaque l'espèce dont un talent a la brique `heldItemType` (Plaque
 * Terre → Arceus Sol), pour la montrer (portrait d'une quête qui la donne) ; undefined pour un objet
 * sans type, une Plaque sans forme de son type ou un contenu sans la brique.
 */
export function heldTypeForm(ctx: GameContext, itemId: string): PokemonForm | undefined {
  const type = heldItemType(ctx, itemId);
  if (type === undefined) return undefined;
  for (const s of allSpecies) {
    // Talents des données (sans passer par le cache des espèces : la boucle les parcourt toutes).
    if (!hasHeldItemTypeAbility(ctx, s.abilities)) continue;
    const form = speciesForms(s.id).find((f) => f.types.length === 1 && f.types[0] === type);
    if (form) return form;
  }
  return undefined;
}

/** L'espèce a-t-elle un talent possible avec la brique `heldItemType` (Multi-Type d'Arceus) ? */
function speciesTakesHeldItemType(ctx: GameContext, speciesId: number): boolean {
  return hasHeldItemTypeAbility(ctx, ctx.species(speciesId)?.abilities ?? []);
}

/** Un de ces talents a-t-il la brique `heldItemType` ? */
function hasHeldItemTypeAbility(ctx: GameContext, abilities: readonly { name: string }[]): boolean {
  return abilities.some((a) => ctx.ability(a.name)?.effects.some((e) => e.type === 'heldItemType'));
}

/**
 * Types qui décident des objets de type qu'un Pokémon peut tenir : ceux de sa forme durable
 * (régionale…), ceux de son espèce quand sa forme vient de ce qu'il tient (Méga-Gemme, objet de
 * forme, Plaque de Multi-Type), puisqu'elle disparaît quand il le lâche.
 */
function holdingTypes(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'speciesId' | 'formId'> & { megaStone?: string | null },
): readonly string[] {
  const heldForm = !!pokemon.megaStone || speciesTakesHeldItemType(ctx, pokemon.speciesId);
  return ctx.species(pokemon.speciesId, heldForm ? null : pokemon.formId)?.types ?? [];
}

/**
 * Le Pokémon peut-il tenir cet objet ? Une Plaque (effet `typeChange`), seulement une espèce dont
 * un talent possible a la brique `heldItemType` (Arceus), même tant que son talent n'est pas
 * débloqué ; un objet de type (Charbon…), seulement un Pokémon de ce type (`holdingTypes`) ; les
 * autres objets à bonus, tous. Un objet qui ne se tient pas pour un bonus : non.
 */
export function canHoldItem(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'speciesId' | 'formId'> & { megaStone?: string | null },
  itemId: string,
): boolean {
  const effect = heldBonusEffect(ctx, itemId);
  if (!effect) return false;
  if (heldItemType(ctx, itemId) !== undefined) {
    return speciesTakesHeldItemType(ctx, pokemon.speciesId);
  }
  if (effect.bonus !== 'typeDamage' || !effect.attackType) return true;
  return holdingTypes(ctx, pokemon).includes(effect.attackType);
}

/** Le talent en vigueur du Pokémon lui fait-il prendre le type de son objet tenu (Multi-Type) ? */
export function takesHeldItemType(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'speciesId' | 'formId' | 'ability'>,
): boolean {
  return !!ctx
    .ability(effectiveAbility(ctx, pokemon))
    ?.effects.some((e) => e.type === 'heldItemType');
}

/**
 * Forme que doit avoir le Pokémon d'après son talent et son objet tenu (Multi-Type) : celle de son
 * espèce qui n'a que le type de la Plaque (Arceus Feu), null pour sa forme normale (sans Plaque,
 * Plaque de son type d'origine ou d'un type sans forme). undefined = le Pokémon n'est pas concerné
 * et garde sa forme : talent sans la brique, forme tenue par une Méga-Gemme ou un objet de forme,
 * ou forme d'une autre sorte (régionale…).
 */
export function heldTypeFormId(
  ctx: GameContext,
  pokemon: Pick<PokemonInstance, 'speciesId' | 'formId' | 'ability' | 'heldItem'> & {
    megaStone: string | null;
  },
): number | null | undefined {
  if (pokemon.megaStone !== null || !takesHeldItemType(ctx, pokemon)) return undefined;
  const typeForms = speciesForms(pokemon.speciesId).filter((f) => f.types.length === 1);
  if (pokemon.formId != null && !typeForms.some((f) => f.id === pokemon.formId)) return undefined;
  const type = pokemon.heldItem ? heldItemType(ctx, pokemon.heldItem.itemId) : undefined;
  return typeForms.find((f) => type !== undefined && f.types[0] === type)?.id ?? null;
}
