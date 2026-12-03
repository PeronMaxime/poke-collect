/**
 * Zones qu'attend l'étape en cours d'une quête : la carte de la zone porte alors l'étiquette
 * « Quête » dans l'onglet Expéditions.
 */
import type { Quest } from '@poke/content';
import { isActionCondition } from '@poke/game-core';
import type { QuestProgressDto } from '@poke/shared';

/**
 * Quêtes en cours dont l'étape demande d'aller dans une zone (expédition, objet de quête ou
 * capture dans cette zone), regroupées par zone. Une quête terminée ou à réclamer n'en demande
 * plus ; une quête inconnue du contenu est ignorée.
 */
export function questZones(
  quests: readonly QuestProgressDto[],
  questById: (id: string) => Quest | undefined,
): Map<string, Quest[]> {
  const byZone = new Map<string, Quest[]>();
  for (const state of quests) {
    if (state.status !== 'active') continue;
    const quest = questById(state.questId);
    const step = quest?.steps[state.step];
    if (!quest || !step) continue;
    // Seules les étapes « action » demandent une zone ; elles ne sont jamais dans un « allOf ».
    const c = step.condition;
    const zoneId = isActionCondition(c) ? c.zoneId : null;
    if (zoneId) byZone.set(zoneId, [...(byZone.get(zoneId) ?? []), quest]);
  }
  return byZone;
}
