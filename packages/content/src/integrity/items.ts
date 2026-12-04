import { getForm, getSpecies } from '@poke/data';
import { lowestUnitPrice } from '../schemas';
import type { ItemEffect } from '../schemas';
import { KNOWN_NATURES, KNOWN_TYPES, formError } from './context';
import type { IntegrityCheck } from './context';

/**
 * Bonus d'objet tenu : un type connu pour les dégâts d'un type, un intervalle pour le soin régulier
 * (Restes), et ni l'un ni l'autre ailleurs (avertissement : ils seraient ignorés).
 */
function checkHeldBonus(
  { add }: IntegrityCheck,
  itemId: string,
  effect: Extract<ItemEffect, { type: 'heldBonus' }>,
): void {
  if (effect.bonus === 'typeDamage') {
    if (!effect.attackType || !KNOWN_TYPES.has(effect.attackType)) {
      add('error', 'item', itemId, `Objet tenu : type « ${effect.attackType ?? ''} » inconnu`);
    }
  } else if (effect.attackType) {
    add('warning', 'item', itemId, 'Objet tenu : type ignoré hors bonus de dégâts d’un type');
  }
  if (effect.bonus === 'hpRegen' && effect.intervalSeconds === undefined) {
    add('error', 'item', itemId, 'Objet tenu : soin régulier sans intervalle');
  } else if (effect.bonus !== 'hpRegen' && effect.intervalSeconds !== undefined) {
    add('warning', 'item', itemId, 'Objet tenu : intervalle ignoré hors soin régulier');
  }
}

/**
 * Objets : effets cohérents (formes des Méga-Gemmes et des objets de forme), revente jamais plus
 * chère que l'achat.
 */
export function checkItems(check: IntegrityCheck): void {
  const { content, add } = check;
  for (const item of content.items) {
    const types = item.effects.map((e) => e.type);
    if (new Set(types).size !== types.length) {
      add('warning', 'item', item.id, 'Plusieurs effets du même type');
    }
    for (const effect of item.effects) {
      if (effect.type === 'mint' && !KNOWN_NATURES.has(effect.nature)) {
        add('error', 'item', item.id, `Aromate : nature « ${effect.nature} » inconnue`);
      }
      if (effect.type === 'fossil') {
        if (!getSpecies(effect.speciesId)) {
          add('error', 'item', item.id, `Fossile : espèce ${effect.speciesId} inconnue`);
        }
        const form = formError(effect);
        if (form) add('error', 'item', item.id, `Fossile : ${form}`);
      }
      if (effect.type === 'summon') {
        if (!getSpecies(effect.speciesId)) {
          add('error', 'item', item.id, `Invocation : espèce ${effect.speciesId} inconnue`);
        }
        const form = formError(effect);
        if (form) add('error', 'item', item.id, `Invocation : ${form}`);
      }
      if (effect.type === 'berryPlant' && effect.minYield > effect.maxYield) {
        add(
          'error',
          'item',
          item.id,
          `Plante : récolte minimale (${effect.minYield}) supérieure à la maximale (${effect.maxYield})`,
        );
      }
      if (effect.type === 'megaEvolution' && getForm(effect.formId)?.kind !== 'mega') {
        add('error', 'item', item.id, `Méga-Gemme : ${effect.formId} n'est pas une forme Méga`);
      }
      if (effect.type === 'heldBonus') checkHeldBonus(check, item.id, effect);
      if (effect.type === 'formChange') {
        const kind = getForm(effect.formId)?.kind;
        if (!kind)
          add('error', 'item', item.id, `Objet de forme : forme ${effect.formId} inconnue`);
        else if (kind === 'mega' || kind === 'regional') {
          add(
            'error',
            'item',
            item.id,
            `Objet de forme : ${effect.formId} est une forme ${kind === 'mega' ? 'Méga (effet Méga-Évolution)' : 'régionale'}`,
          );
        }
      }
    }
    if (item.category === 'formItem' && !types.includes('formChange')) {
      add('warning', 'item', item.id, 'Objet de forme sans effet « Changement de forme »');
    }
    const typeChange = item.effects.find((e) => e.type === 'typeChange');
    if (typeChange && !KNOWN_TYPES.has(typeChange.pokemonType)) {
      add('error', 'item', item.id, `Plaque : type « ${typeChange.pokemonType} » inconnu`);
    }
    // Seul un objet à bonus se donne à tenir : une Plaque sans bonus ne servirait à rien.
    if (typeChange && !types.includes('heldBonus')) {
      add('warning', 'item', item.id, 'Changement de type sans effet « Objet tenu à bonus »');
    }
    if (item.category === 'heldItem' && !types.includes('heldBonus')) {
      add('warning', 'item', item.id, 'Objet tenu sans effet « Bonus d’objet tenu »');
    }
    // Revendre plus cher qu'on achète ferait de l'argent à l'infini.
    const unitPrice = lowestUnitPrice(content.shopEntries, item.id);
    if (item.sellPrice !== null && unitPrice !== null && item.sellPrice > unitPrice) {
      add(
        'error',
        'item',
        item.id,
        `Prix de revente (${item.sellPrice} ₽) supérieur au prix d’achat en boutique (${Math.floor(unitPrice)} ₽ l’unité)`,
      );
    }
  }
}
