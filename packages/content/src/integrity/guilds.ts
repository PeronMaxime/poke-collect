import {
  CHEST_RARITIES,
  CHEST_RARITY_LABELS,
  GUILD_QUEST_DIFFICULTIES,
  GUILD_QUEST_DIFFICULTY_LABELS,
  GUILD_OBJECTIVE_TABS,
  GUILD_QUEST_PERIODS,
  MENU_TABS,
  tabUnlock,
} from '../schemas';
import type { GameContentData, GuildQuest, UnlockCondition } from '../schemas';
import { KNOWN_TYPES } from './context';
import type { IntegrityCheck } from './context';

/** Texte stable d'une condition : mêmes clés, même ordre (une condition relue de la base peut les mélanger). */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

const sameUnlock = (a: UnlockCondition, b: UnlockCondition) => canonical(a) === canonical(b);

/**
 * Alerte si la condition d'une quête de guilde active diffère de celle de l'onglet de son objectif
 * (`GUILD_OBJECTIVE_TABS`) : plus souple, la quête sort avant que ses membres puissent l'avancer ;
 * plus stricte, elle sort après eux. Un réglage de l'onglet changé dans l'admin se voit ici.
 */
function checkQuestFeatureUnlock(
  content: GameContentData,
  quest: GuildQuest,
  add: IntegrityCheck['add'],
): void {
  const tab = GUILD_OBJECTIVE_TABS[quest.objective.type];
  const expected = tabUnlock(content.balance, tab);
  if (!quest.enabled || sameUnlock(quest.unlock, expected)) return;
  const label = MENU_TABS.find((t) => t.id === tab)?.label ?? tab;
  add(
    'warning',
    'guildQuest',
    quest.id,
    expected.type === 'always'
      ? `Condition de déblocage alors que l’onglet « ${label} », dont dépend son objectif, est ouvert d’office`
      : `Condition de déblocage différente de celle de l’onglet « ${label} », dont dépend son objectif : elle sort avant ou après que ses membres puissent la faire avancer`,
  );
}

/** Guildes : modèles de quêtes, lots des coffres, quantités demandées par les réglages. */
export function checkGuilds(check: IntegrityCheck): void {
  const { content, add, checkUnlock, itemIds } = check;
  for (const quest of content.guildQuests) {
    const { objective } = quest;
    if (
      objective.type === 'catchPokemon' &&
      objective.pokemonType &&
      !KNOWN_TYPES.has(objective.pokemonType)
    ) {
      add('error', 'guildQuest', quest.id, `Type « ${objective.pokemonType} » inconnu`);
    }
    if (quest.enabled && !quest.daily && !quest.weekly) {
      add('warning', 'guildQuest', quest.id, 'Ni quête du jour ni de la semaine : jamais tirée');
    }
    checkUnlock('guildQuest', quest.id, quest.unlock);
    checkQuestFeatureUnlock(content, quest, add);
  }
  for (const entry of content.chestEntries) {
    if (!itemIds.has(entry.itemId)) {
      add('error', 'chestEntry', entry.id, `Objet « ${entry.itemId} » inconnu`);
    }
    checkUnlock('chestEntry', entry.id, entry.unlock);
  }
  for (const difficulty of GUILD_QUEST_DIFFICULTIES) {
    const label = GUILD_QUEST_DIFFICULTY_LABELS[difficulty].toLowerCase();
    for (const period of GUILD_QUEST_PERIODS) {
      const quests = content.guildQuests.filter(
        (q) => q.enabled && q.difficulty === difficulty && q[period],
      ).length;
      const wanted = content.balance.guilds.quests[period][difficulty].count;
      if (quests < wanted) {
        add(
          'warning',
          'guildQuest',
          null,
          `${wanted} quête(s) ${label}(s) ${period === 'daily' ? 'par jour' : 'par semaine'}, mais ${quests} modèle(s) actif(s) : il y en aura moins`,
        );
      }
    }
  }
  for (const rarity of CHEST_RARITIES) {
    const label = `« ${CHEST_RARITY_LABELS[rarity]} »`;
    const entries = content.chestEntries.filter((e) => e.enabled && e.rarity === rarity);
    if (!entries.some((e) => e.unlock.type === 'always')) {
      add(
        'warning',
        'chestEntry',
        null,
        `Coffre ${label} : aucun lot sans condition, un débutant peut ne rien pouvoir en tirer`,
      );
    }
  }
}
