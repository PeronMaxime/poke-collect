import { getSpecies } from '@poke/data';
import type { IntegrityCheck } from './context';

/**
 * Casino : chaque lot cite un objet ou une espèce qui existe, et sa condition de déblocage des
 * régions, dresseurs ou quêtes qui existent. Le taux de retour de la machine à
 * sous demande ses règles : son alerte est dans `game-core` (`rule-issues.ts`).
 */
export function checkCasino(check: IntegrityCheck): void {
  const { balance, itemIds, add, checkUnlock } = check;
  for (const prize of balance.casino.prizes) {
    const { reward } = prize;
    if (prize.unlock) checkUnlock('balance', prize.id, prize.unlock);
    if (reward.type === 'item' && !itemIds.has(reward.itemId)) {
      add(
        'error',
        'balance',
        prize.id,
        `Casino : lot « ${prize.id} », objet « ${reward.itemId} » inconnu`,
      );
    }
    if (reward.type === 'pokemon' && !getSpecies(reward.speciesId)) {
      add(
        'error',
        'balance',
        prize.id,
        `Casino : lot « ${prize.id} », espèce ${reward.speciesId} inconnue`,
      );
    }
  }
  if (balance.casino.prizes.length === 0) {
    add('warning', 'balance', null, 'Casino : aucun lot, les jetons ne servent qu’à jouer');
  }
}
