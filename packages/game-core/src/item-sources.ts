import type {
  CasinoPrize,
  ChestEntry,
  ChestRarity,
  Collection,
  Dungeon,
  ExpeditionCompletion,
  LootEntry,
  Quest,
  QuestCondition,
  ShopEntry,
  Trainer,
  UndergroundTier,
  UnlockCondition,
  Zone,
} from '@poke/content';
import type { GameContext } from './context';

/**
 * Façons d'obtenir un objet dans le contenu jouable (wiki du jeu) : boutique, butins (expéditions,
 * dresseurs, donjons, souterrains), objets de quête, récompenses, coffres de guilde, ferme. Ne
 * regarde pas l'état du joueur : une source verrouillée (article à débloquer…) est listée.
 */

/** Objet de quête : trouvé en expédition pendant l'étape qui le demande. */
type QuestItemCondition = Extract<QuestCondition, { type: 'questItem' }>;

/** Une façon d'obtenir un objet ; `quantity` = objets donnés en une fois. */
export type ItemSource =
  /** Article actif de la boutique ; `unitPrice` = prix d'un objet du lot. */
  | { kind: 'shop'; entry: ShopEntry; unitPrice: number }
  /** Offert avec l'achat d'un autre article (`quantity` tous les `every` objets achetés). */
  | { kind: 'shopGift'; entry: ShopEntry; every: number; quantity: number }
  /** Butin d'expédition : `loot.chance` à chaque tirage de butin. */
  | { kind: 'zone'; zone: Zone; loot: LootEntry }
  /** Butin d'un combat de dresseur gagné : `rolls` tirages par victoire. */
  | { kind: 'trainer'; trainer: Trainer; loot: LootEntry; rolls: number }
  /** Butin d'un donjon réussi : `rolls` tirages par victoire. */
  | { kind: 'dungeon'; dungeon: Dungeon; loot: LootEntry; rolls: number }
  /** Méga-Gemme laissée par le boss d'un donjon, avec la probabilité `chance` (0 à 1). */
  | { kind: 'dungeonGem'; dungeon: Dungeon; chance: number }
  /**
   * Butin des souterrains : `loot.chance` à chaque coup de pioche donné dans la zone ; `unlock` :
   * condition du butin supplémentaire qui le donne (absente : butin de la zone).
   */
  | { kind: 'underground'; tier: UndergroundTier; loot: LootEntry; unlock?: UnlockCondition }
  /** Objet de quête : trouvé pendant l'étape `stepIndex` (0 = la première). */
  | { kind: 'questItem'; quest: Quest; stepIndex: number; condition: QuestItemCondition }
  /** Récompense d'une quête, d'une collection ou d'une complétion d'expédition. */
  | { kind: 'questReward'; quest: Quest; quantity: number }
  | { kind: 'collection'; collection: Collection; quantity: number }
  | { kind: 'completion'; completion: ExpeditionCompletion; quantity: number }
  /** Lot d'un coffre de guilde de la rareté de `entry`. */
  | { kind: 'chest'; entry: ChestEntry }
  /** Coffre gagné en terminant une quête de guilde (du jour ou de la semaine) de ces difficultés. */
  | {
      kind: 'guildQuest';
      rarity: ChestRarity;
      tiers: { period: 'daily' | 'weekly'; difficulty: 'easy' | 'hard' }[];
    }
  /** Baie récoltée à la ferme après l'avoir plantée. */
  | { kind: 'farm' }
  /** Lot de la boutique du casino, payé en jetons. */
  | { kind: 'casino'; prize: CasinoPrize; quantity: number }
  /** Donné à chaque nouveau joueur. */
  | { kind: 'start'; quantity: number };

export type ItemSourceKind = ItemSource['kind'];

/** Article affiché aux joueurs à l'instant `now` (ms) : actif et pas encore terminé. */
const shopEntryLive = (entry: ShopEntry, now: number) =>
  entry.enabled && (!entry.availableUntil || Date.parse(entry.availableUntil) > now);

/** Quantité d'un objet dans une liste de piles (0 s'il n'y est pas). */
const quantityOf = (stacks: readonly { itemId: string; quantity: number }[], itemId: string) =>
  stacks.reduce((sum, s) => (s.itemId === itemId ? sum + s.quantity : sum), 0);

/** Entrées d'une table de butin pour cet objet. */
function lootEntries(ctx: GameContext, tableId: string | null, itemId: string): LootEntry[] {
  const table = tableId ? ctx.lootTable(tableId) : undefined;
  return table?.entries.filter((e) => e.itemId === itemId) ?? [];
}

function lootSources(ctx: GameContext, itemId: string): ItemSource[] {
  const sources: ItemSource[] = [];
  for (const zone of ctx.zones) {
    for (const loot of lootEntries(ctx, zone.lootTableId, itemId)) {
      sources.push({ kind: 'zone', zone, loot });
    }
  }
  for (const trainer of ctx.trainers) {
    if (trainer.lootRolls === 0) continue;
    for (const loot of lootEntries(ctx, trainer.lootTableId, itemId)) {
      sources.push({ kind: 'trainer', trainer, loot, rolls: trainer.lootRolls });
    }
  }
  for (const dungeon of ctx.dungeons) {
    if (dungeon.lootRolls > 0) {
      for (const loot of lootEntries(ctx, dungeon.lootTableId, itemId)) {
        sources.push({ kind: 'dungeon', dungeon, loot, rolls: dungeon.lootRolls });
      }
    }
    if (dungeon.gemItemId === itemId && dungeon.gemChance > 0) {
      sources.push({ kind: 'dungeonGem', dungeon, chance: dungeon.gemChance });
    }
  }
  for (const tier of ctx.balance.underground.tiers) {
    for (const loot of lootEntries(ctx, tier.lootTableId, itemId)) {
      sources.push({ kind: 'underground', tier, loot });
    }
    for (const extra of tier.extraLoot ?? []) {
      for (const loot of lootEntries(ctx, extra.lootTableId, itemId)) {
        sources.push({ kind: 'underground', tier, loot, unlock: extra.unlock });
      }
    }
  }
  return sources;
}

function rewardSources(ctx: GameContext, itemId: string): ItemSource[] {
  const sources: ItemSource[] = [];
  for (const quest of ctx.quests) {
    quest.steps.forEach((step, stepIndex) => {
      const condition = step.condition;
      if (condition.type === 'questItem' && condition.itemId === itemId) {
        sources.push({ kind: 'questItem', quest, stepIndex, condition });
      }
    });
    const quantity = quantityOf(quest.rewards.items, itemId);
    if (quantity > 0) sources.push({ kind: 'questReward', quest, quantity });
  }
  for (const collection of ctx.content.collections) {
    const quantity = quantityOf(collection.rewards.items, itemId);
    if (quantity > 0) sources.push({ kind: 'collection', collection, quantity });
  }
  for (const completion of ctx.balance.expeditionCompletions ?? []) {
    if (completion.regionId !== null && !ctx.region(completion.regionId)) continue;
    const quantity = quantityOf(completion.rewards.items, itemId);
    if (quantity > 0) sources.push({ kind: 'completion', completion, quantity });
  }
  return sources;
}

function guildSources(ctx: GameContext, itemId: string): ItemSource[] {
  const sources: ItemSource[] = ctx.chestEntries
    .filter((entry) => entry.enabled && entry.itemId === itemId)
    .map((entry) => ({ kind: 'chest', entry }));
  const chest = ctx.itemEffect(itemId, 'guildChest');
  if (chest) {
    const { quests } = ctx.balance.guilds;
    const tiers = (['daily', 'weekly'] as const).flatMap((period) =>
      (['easy', 'hard'] as const)
        .filter((difficulty) => {
          const tier = quests[period][difficulty];
          return tier.count > 0 && tier.chest === chest.rarity;
        })
        .map((difficulty) => ({ period, difficulty })),
    );
    if (tiers.length > 0) sources.push({ kind: 'guildQuest', rarity: chest.rarity, tiers });
  }
  return sources;
}

/**
 * Toutes les façons d'obtenir l'objet, dans l'ordre : boutique, butins, quêtes et récompenses,
 * guildes, ferme, inventaire de départ. `now` (ms) écarte les articles dont la vente est finie.
 */
export function itemSources(ctx: GameContext, itemId: string, now: number): ItemSource[] {
  const sources: ItemSource[] = [];
  for (const entry of ctx.shopEntries) {
    if (!shopEntryLive(entry, now)) continue;
    if (entry.itemId === itemId) {
      sources.push({ kind: 'shop', entry, unitPrice: entry.price / entry.lotSize });
    }
    if (entry.gift?.itemId === itemId) {
      const { every, quantity } = entry.gift;
      sources.push({ kind: 'shopGift', entry, every, quantity });
    }
  }
  sources.push(...lootSources(ctx, itemId), ...rewardSources(ctx, itemId));
  sources.push(...guildSources(ctx, itemId));
  if (ctx.itemEffect(itemId, 'berryPlant')) sources.push({ kind: 'farm' });
  for (const prize of ctx.balance.casino.prizes) {
    if (prize.reward.type === 'item' && prize.reward.itemId === itemId) {
      sources.push({ kind: 'casino', prize, quantity: prize.reward.quantity });
    }
  }
  const start = quantityOf(ctx.balance.newPlayer.startingInventory, itemId);
  if (start > 0) sources.push({ kind: 'start', quantity: start });
  return sources;
}
