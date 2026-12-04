import { getForm, getSpecies } from '@poke/data';
import { CHEST_RARITY_LABELS } from '@poke/content';
import type { ItemEffect } from '@poke/content';
import { formatDuration } from './format';
import { natureLabel, typeLabel } from './names';

/**
 * Effet d'un objet en une phrase, et mise en forme des bonus (pourcentages, multiplicateurs, taux chromatique).
 */

export function effectText(effect: ItemEffect): string {
  switch (effect.type) {
    case 'ball':
      return effect.guaranteed ? 'Capture assurée' : `Capture × ${effect.catchMultiplier}`;
    case 'captureBoost':
      return `Capture × ${effect.multiplier} (consommée à chaque tentative)`;
    case 'breedingIvs':
      return `Pension : ${effect.count} IV transmis`;
    case 'breedingNature':
      return `Pension : transmet la nature${effect.chance < 1 ? ` (${Math.round(effect.chance * 100)} %)` : ''}`;
    case 'shinyCharm':
      return `Dans le sac : chromatique × ${effect.multiplier}`;
    case 'ivCap':
      return effect.all ? 'Sur un Pokémon : 6 IV à 31' : 'Sur un Pokémon : 1 IV au choix à 31';
    case 'mint':
      return `Sur un Pokémon : nature ${natureLabel(effect.nature)}`;
    case 'abilityChange':
      return effect.hidden
        ? 'Sur un Pokémon : donne son talent caché'
        : 'Sur un Pokémon : donne un talent normal au hasard, puis l’autre';
    case 'fossil':
      return `Laboratoire : ${getSpecies(effect.speciesId)?.nameFr ?? `#${effect.speciesId}`} en ${formatDuration(effect.minutes)}`;
    case 'megaEvolution':
      return `Au PC : Méga-Évolution en ${getForm(effect.formId)?.nameFr ?? `forme ${effect.formId}`}`;
    case 'formChange':
      return `Au PC : tenu, change la forme en ${getForm(effect.formId)?.nameFr ?? `forme ${effect.formId}`}`;
    case 'revive':
      return 'Ranime un Pokémon K.O.';
    case 'battleHeal':
      return `En combat : soigne ${Math.round(effect.fraction * 100)} % des PV du Pokémon actif${
        effect.cooldownSeconds > 0 ? ` (une fois toutes les ${effect.cooldownSeconds} s)` : ''
      }`;
    case 'happiness':
      return `Sur un Pokémon : bonheur +${effect.amount}`;
    case 'levelUp':
      return `Sur un Pokémon : +${effect.levels} niveau${effect.levels > 1 ? 'x' : ''}`;
    case 'encounterBoost':
      return `Expédition : rencontres ${formatMultiplier(effect.multiplier)} le temps de son effet`;
    case 'guildChest':
      return `Coffre ${CHEST_RARITY_LABELS[effect.rarity]} : à ouvrir`;
    case 'farmPlot':
      return `Ferme : une parcelle de plus, aussitôt (prix ${formatMultiplier(effect.priceGrowth)} à chaque achat)`;
    case 'berryPlant':
      return `Ferme : pousse en ${formatDuration(effect.minutes)}, donne ${yieldRange(effect)} baies`;
    case 'heldBonus':
      return `Tenu au PC : ${heldBonusText(effect, effect.percent)} au niveau maximal`;
    case 'typeChange':
      return `Arceus seul la tient ; avec Multi-Type, il devient de type ${typeLabel(effect.pokemonType)}`;
    case 'summon':
      return `Depuis le sac : invoque ${getSpecies(effect.speciesId)?.nameFr ?? `#${effect.speciesId}`} N.${effect.battle.level ?? effect.level} pour un combat (consommée)`;
  }
}

/** Nombre au plus à une décimale, à la française : 12 → « 12 », 6.5 → « 6,5 ». */
const decimal = (n: number) => (Math.round(n * 10) / 10).toLocaleString('fr-FR');

/**
 * Bonus d'un objet tenu pour `percent` (celui de son niveau, voir `heldBonusPercent`) :
 * « attaques Feu +12 % », « Vitesse +8 % », « gains de bonheur × 2,2 », « PV +2,5 % toutes les 5 s
 * en combat ».
 */
export function heldBonusText(
  effect: Extract<ItemEffect, { type: 'heldBonus' }>,
  percent: number,
): string {
  const plus = `+${decimal(percent)} %`;
  switch (effect.bonus) {
    case 'typeDamage':
      return `attaques ${typeLabel(effect.attackType ?? '')} ${plus}`;
    case 'physicalDamage':
      return `attaques physiques ${plus}`;
    case 'specialDamage':
      return `attaques spéciales ${plus}`;
    case 'superEffectiveDamage':
      return `attaques super efficaces ${plus}`;
    case 'speed':
      return `Vitesse en combat ${plus}`;
    case 'critChance':
      return `chance de coup critique +${decimal(percent)} point${percent >= 2 ? 's' : ''}`;
    case 'xp':
      return `XP ${plus}`;
    case 'money':
      return `argent des combats ${plus}`;
    case 'happiness':
      return `gains de bonheur × ${decimal(1 + percent / 100)}`;
    case 'hpRegen': {
      // Deux décimales : 6,25 % (1/16 des PV) au niveau maximal, 3,75 % au niveau 3.
      const share = (Math.round(percent * 100) / 100).toLocaleString('fr-FR');
      return `PV +${share} % toutes les ${decimal(effect.intervalSeconds ?? 0)} s en combat`;
    }
  }
}

/** Baies récoltées d'une plantation : « 1 à 3 ». */
export const yieldRange = (effect: { minYield: number; maxYield: number }) =>
  effect.maxYield > effect.minYield
    ? `${effect.minYield} à ${effect.maxYield}`
    : `${effect.minYield}`;

/** Bonus d'un multiplicateur : 1.01 → « 1 % », 1.255 → « 25,5 % ». */
export const formatPercentBonus = (multiplier: number) =>
  `${(Math.round((multiplier - 1) * 1000) / 10).toLocaleString('fr-FR')} %`;

/** Probabilité shiny lisible : « 1 / 4 096 » (« 100 % » et « 0 » aux bornes). */
export function formatShinyRate(probability: number): string {
  if (probability >= 1) return '100 %';
  if (probability <= 0) return '0';
  return `1 / ${Math.round(1 / probability).toLocaleString('fr-FR')}`;
}

/** Multiplicateur lisible : « × 1,5 ». */
export const formatMultiplier = (m: number) =>
  `× ${m.toLocaleString('fr-FR', { maximumFractionDigits: 2 })}`;
