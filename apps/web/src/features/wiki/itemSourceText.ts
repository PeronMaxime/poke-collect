/**
 * Une source d'objet en une phrase (fiche d'un objet dans le wiki) : où, à quelle chance, combien.
 */
import { CHEST_RARITY_LABELS } from '@poke/content';
import type { LootEntry, PurchaseLimit, ShopEntry } from '@poke/content';
import type { GameContext, ItemSource } from '@poke/game-core';
import {
  formatCoins,
  formatMoney,
  formatPercent,
  itemName,
  lowerFirst,
  questConditionText,
  trainerName,
  unlockConditionText,
} from '../../lib/labels';

/** Probabilité (0 à 1) : « 12,5 % », « 0,25 % ». */
/** Quantité d'un tirage réussi : « 1 », « 2 à 5 ». */
const quantityText = (min: number, max: number) => (max > min ? `${min} à ${max}` : `${min}`);

const lootText = (loot: LootEntry) =>
  `${formatPercent(loot.chance)}, ${quantityText(loot.min, loot.max)} à la fois`;

/** Butin d'une zone en bref : « 1,5 % » ; « 20 %, 1 à 3 » s'il en tombe plusieurs à la fois. */
export const shortLootText = (loot: LootEntry) =>
  loot.max > 1
    ? `${formatPercent(loot.chance)}, ${quantityText(loot.min, loot.max)}`
    : formatPercent(loot.chance);

/** Prix d'un article : « 200 ₽ », « 10 pour 1 800 ₽ ». */
export const shopPriceText = (entry: ShopEntry) =>
  `${entry.lotSize > 1 ? `${entry.lotSize} pour ` : ''}${formatMoney(entry.price)}`;

const PERIOD_LABELS: Record<PurchaseLimit['period'], string> = {
  total: 'au total',
  day: 'par jour',
  week: 'par semaine',
};

/** Ce qui borne un article : limite d'achat, condition, fin de la vente. */
function shopNotes(ctx: GameContext, entry: ShopEntry): string[] {
  const notes: string[] = [];
  if (entry.purchaseLimit) {
    const { lots, period } = entry.purchaseLimit;
    notes.push(`${lots} lot${lots > 1 ? 's' : ''} au plus ${PERIOD_LABELS[period]}`);
  }
  const unlock = unlockConditionText(ctx, entry.unlock);
  if (unlock) notes.push(`à débloquer : ${lowerFirst(unlock)}`);
  if (entry.availableUntil) {
    const until = new Date(entry.availableUntil).toLocaleDateString('fr-FR');
    notes.push(`jusqu’au ${until}`);
  }
  return notes;
}

const regionName = (ctx: GameContext, regionId: string | null) =>
  regionId ? ` (${ctx.region(regionId)?.name ?? regionId})` : '';

const PERIOD_NAMES = { daily: 'du jour', weekly: 'de la semaine' } as const;
const DIFFICULTY_NAMES = { easy: 'faciles', hard: 'difficiles' } as const;

/** La source en clair : « Route 1 (Kanto) : 20 % par tirage de butin, 1 à 3 à la fois ». */
export function itemSourceText(ctx: GameContext, source: ItemSource): string {
  switch (source.kind) {
    case 'shop': {
      const { entry } = source;
      const category = ctx.shopCategories.find((c) => c.id === entry.categoryId)?.name;
      const notes = shopNotes(ctx, entry);
      return `${category ? `Onglet « ${category} » : ` : ''}${shopPriceText(entry)}${
        notes.length > 0 ? ` (${notes.join(', ')})` : ''
      }`;
    }
    case 'shopGift':
      return `Offert : ${source.quantity} tous les ${source.every} « ${itemName(ctx, source.entry.itemId)} » achetés d’un coup`;
    case 'zone':
      return `${source.zone.name}${regionName(ctx, source.zone.regionId)} : ${lootText(source.loot)}, à chaque tirage de butin`;
    case 'trainer': {
      const { trainer, rolls } = source;
      const once = trainer.repeatable ? '' : ', une seule victoire possible';
      return `${trainer.trainerClass} ${trainerName(trainer)}${regionName(ctx, trainer.regionId)} : ${lootText(source.loot)}, ${rolls} tirage${rolls > 1 ? 's' : ''} par victoire${once}`;
    }
    case 'dungeon': {
      const { dungeon, rolls } = source;
      return `${dungeon.name}${regionName(ctx, dungeon.regionId)} : ${lootText(source.loot)}, ${rolls} tirage${rolls > 1 ? 's' : ''} par victoire`;
    }
    case 'dungeonGem':
      return `Boss du donjon ${source.dungeon.name}${regionName(ctx, source.dungeon.regionId)} : ${formatPercent(source.chance)} par victoire`;
    case 'underground': {
      const { tier, loot } = source;
      const unlock = tier.unlock ? unlockConditionText(ctx, tier.unlock) : null;
      const extra = source.unlock ? unlockConditionText(ctx, source.unlock) : null;
      return `Palier ${tier.level}, ${tier.name} : ${lootText(loot)}, à chaque coup de pioche${
        unlock ? ` (zone à ouvrir : ${lowerFirst(unlock)})` : ''
      }${extra ? ` (à débloquer : ${lowerFirst(extra)})` : ''}`;
    }
    case 'questItem': {
      const { quest, stepIndex, condition } = source;
      return `Quête « ${quest.name} », étape ${stepIndex + 1} : ${questConditionText(ctx, condition)}, ${condition.chance} % par rencontre ; trouvé seulement pendant cette étape et rendu à la réclamation`;
    }
    case 'questReward':
      return `Récompense de la quête « ${source.quest.name} » : ${source.quantity}`;
    case 'collection':
      return `Récompense de la collection « ${source.collection.name} » : ${source.quantity}`;
    case 'completion':
      return `Complétion d’expédition « ${source.completion.name} » : ${source.quantity}`;
    case 'chest': {
      const { entry } = source;
      const unlock = unlockConditionText(ctx, entry.unlock);
      return `Coffre de guilde ${CHEST_RARITY_LABELS[entry.rarity]} : lot de ${entry.lotSize}${
        unlock ? ` (à débloquer : ${lowerFirst(unlock)})` : ''
      }`;
    }
    case 'guildQuest': {
      const which = source.tiers
        .map((t) => `${PERIOD_NAMES[t.period]} ${DIFFICULTY_NAMES[t.difficulty]}`)
        .join(', ');
      return `Quêtes de guilde ${which} : un coffre pour chaque participant`;
    }
    case 'farm':
      return 'Récolte de la ferme : une baie plantée en donne d’autres de la même espèce';
    case 'casino':
      return `Boutique du casino : ${source.quantity > 1 ? `${source.quantity} pour ` : ''}${formatCoins(source.prize.coins)}`;
    case 'start':
      return `Donné à chaque nouveau dresseur : ${source.quantity}`;
  }
}
