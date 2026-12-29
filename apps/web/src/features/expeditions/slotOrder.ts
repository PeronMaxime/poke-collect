/**
 * Ordre d'affichage des emplacements d'expédition, choisi par le joueur en glissant les cartes.
 * Il porte sur les emplacements et non sur les expéditions : une place garde son rang quand son
 * expédition est récupérée. Propre à l'appareil ; le serveur ne connaît que le numéro de la place.
 */
import { useState } from 'react';
import { readStoredJson, writeStoredJson } from '../../lib/storage';

const ORDER_KEY = 'dexpedition.expeditionSlotsOrder';

/**
 * Les emplacements 0 à `count` - 1 dans l'ordre enregistré ; ceux qui n'y figurent pas
 * (emplacement gagné depuis) suivent, par numéro.
 */
export function orderedSlots(saved: readonly number[], count: number): number[] {
  const known = [...new Set(saved)].filter((s) => Number.isInteger(s) && s >= 0 && s < count);
  const missing = Array.from({ length: count }, (_, s) => s).filter((s) => !known.includes(s));
  return [...known, ...missing];
}

/**
 * `order` avec les emplacements de `shown` (ceux qui ont une carte) dans leur nouvel ordre ; les
 * autres, libres donc invisibles, gardent leur rang.
 */
export function withShownOrder(order: readonly number[], shown: readonly number[]): number[] {
  const queue = [...shown];
  return order.map((s) => (shown.includes(s) ? queue.shift()! : s));
}

function readOrder(): number[] {
  const raw = readStoredJson(ORDER_KEY);
  return Array.isArray(raw) ? raw.filter((s) => typeof s === 'number') : [];
}

/** Ordre des `count` emplacements, et de quoi enregistrer celui des cartes déplacées. */
export function useSlotOrder(count: number) {
  const [saved, setSaved] = useState(readOrder);
  const order = orderedSlots(saved, count);
  const reorder = (shown: number[]) => {
    // Emplacements enregistrés au-delà de `count` (profil qui en a moins) : gardés à la suite.
    const next = [...withShownOrder(order, shown), ...saved.filter((s) => !order.includes(s))];
    setSaved(next);
    writeStoredJson(ORDER_KEY, next);
  };
  return [order, reorder] as const;
}
