/**
 * Objets du wiki : ce que le joueur peut obtenir, avec leurs sources, prix, porteurs possibles et
 * les évolutions qu'ils déclenchent. Calculé depuis le contenu jouable, sans appel à l'API.
 */
import { useMemo } from 'react';
import { ITEM_CATEGORIES, RARITIES, normalizeBag } from '@poke/content';
import type { Item, ItemCategory } from '@poke/content';
import { evolutionOptions, heldItemForm, heldTypeForm, itemSources } from '@poke/game-core';
import type { GameContext, ItemSource } from '@poke/game-core';
import { useNow } from '../../components/ui';
import { wikiEntries } from './wiki';

/** Qui peut tenir l'objet, et où. */
export type ItemHolder =
  /** Une espèce précise dans une forme (Méga-Gemme, objet de forme, Plaque d'Arceus). */
  | { kind: 'form'; speciesId: number; formId: number | null }
  /** Tout Pokémon de ce type (Charbon : Feu). */
  | { kind: 'type'; type: string }
  /** Tout Pokémon, au PC. */
  | { kind: 'any' }
  /** Un parent déposé à la Pension. */
  | { kind: 'daycare' };

/** Évolution déclenchée par l'objet : de l'espèce (et forme) de départ vers celle d'arrivée. */
interface ItemEvolution {
  fromSpeciesId: number;
  fromFormId: number | null;
  toSpeciesId: number;
  toFormId: number | null;
}

/** Objet tel que le présente le wiki. */
export interface WikiItem {
  item: Item;
  sources: ItemSource[];
  /** Familles de ces sources, dans l'ordre de `SOURCE_GROUPS`, avec leur nombre. */
  groups: { group: SourceGroup; count: number }[];
  /** Prix unitaire le plus bas en boutique ; null = pas en vente. */
  buyPrice: number | null;
  holder: ItemHolder | null;
  evolutions: ItemEvolution[];
}

/** Porteur de l'objet d'après ses effets ; null = l'objet ne se tient pas. */
function itemHolder(ctx: GameContext, item: Item): ItemHolder | null {
  const form = heldItemForm(ctx, item.id) ?? heldTypeForm(ctx, item.id);
  if (form) return { kind: 'form', speciesId: form.speciesId, formId: form.id };
  for (const effect of item.effects) {
    if (effect.type === 'heldBonus') {
      return effect.bonus === 'typeDamage' && effect.attackType
        ? { kind: 'type', type: effect.attackType }
        : { kind: 'any' };
    }
    if (effect.type === 'breedingIvs' || effect.type === 'breedingNature') {
      return { kind: 'daycare' };
    }
  }
  return null;
}

/** Évolutions de toutes les espèces du wiki, rangées par objet demandé (pierres, Câble Link…). */
function evolutionsByItem(ctx: GameContext): Map<string, ItemEvolution[]> {
  const byItem = new Map<string, ItemEvolution[]>();
  for (const { speciesId, formId } of wikiEntries(ctx)) {
    for (const option of evolutionOptions(ctx, speciesId, formId)) {
      const itemIds = new Set(option.methods.flatMap((m) => m.itemId ?? []));
      for (const itemId of itemIds) {
        const list = byItem.get(itemId) ?? [];
        list.push({
          fromSpeciesId: speciesId,
          fromFormId: formId,
          toSpeciesId: option.toSpeciesId,
          toFormId: option.toFormId,
        });
        byItem.set(itemId, list);
      }
    }
  }
  return byItem;
}

/**
 * Objets qu'un joueur peut obtenir (au moins une source), rangés par rareté, prix puis nom.
 * `now` (ms) écarte les articles de boutique dont la vente est finie.
 */
function wikiItems(ctx: GameContext, now: number): WikiItem[] {
  const evolutions = evolutionsByItem(ctx);
  return ctx.content.items
    .map((item): WikiItem => {
      const sources = itemSources(ctx, item.id, now);
      const prices = sources.flatMap((s) => (s.kind === 'shop' ? [s.unitPrice] : []));
      return {
        item,
        sources,
        groups: sourceGroups(sources),
        buyPrice: prices.length > 0 ? Math.min(...prices) : null,
        holder: itemHolder(ctx, item),
        evolutions: evolutions.get(item.id) ?? [],
      };
    })
    .filter((w) => w.sources.length > 0)
    .sort(
      (a, b) =>
        RARITIES.indexOf(a.item.rarity) - RARITIES.indexOf(b.item.rarity) ||
        (a.buyPrice ?? Infinity) - (b.buyPrice ?? Infinity) ||
        a.item.name.localeCompare(b.item.name, 'fr'),
    );
}

const HOUR_MS = 3_600_000;

/** Dernière liste calculée par contenu, avec l'heure de son calcul : partagée entre les écrans. */
const cache = new WeakMap<GameContext, { hour: number; items: WikiItem[] }>();

/**
 * Objets du wiki, recalculés à chaque contenu et à chaque heure (fin des ventes limitées). La
 * liste parcourt tout le contenu pour chaque objet : l'accueil et la liste se partagent le calcul.
 */
export function useWikiItems(ctx: GameContext): WikiItem[] {
  const now = useNow(HOUR_MS);
  return useMemo(() => {
    const hour = Math.floor(now / HOUR_MS);
    const hit = cache.get(ctx);
    if (hit?.hour === hour) return hit.items;
    const items = wikiItems(ctx, now);
    cache.set(ctx, { hour, items });
    return items;
  }, [ctx, now]);
}

/** Rubriques du wiki des objets : les catégories, dans l'ordre et sous les titres du Sac. */
export function itemCategoryTitles(ctx: GameContext): { id: ItemCategory; title: string }[] {
  const { sectionTitles } = normalizeBag(ctx.content.balance.bag);
  return ITEM_CATEGORIES.map((id) => ({ id, title: sectionTitles[id] }));
}

/** Familles de sources, pour le résumé d'une ligne et le filtre « Obtention ». */
export const SOURCE_GROUPS = {
  shop: 'Boutique',
  expedition: 'Expéditions',
  battle: 'Combats',
  dungeon: 'Donjons',
  underground: 'Souterrains',
  quest: 'Quêtes',
  reward: 'Récompenses',
  guild: 'Guilde',
  farm: 'Ferme',
  casino: 'Casino',
  start: 'Départ',
} as const;

export type SourceGroup = keyof typeof SOURCE_GROUPS;

/** Famille d'une source. */
export function sourceGroup(source: ItemSource): SourceGroup {
  switch (source.kind) {
    case 'shop':
    case 'shopGift':
      return 'shop';
    case 'zone':
      return 'expedition';
    case 'trainer':
      return 'battle';
    case 'dungeon':
    case 'dungeonGem':
      return 'dungeon';
    case 'underground':
      return 'underground';
    case 'questItem':
    case 'questReward':
      return 'quest';
    case 'collection':
    case 'completion':
      return 'reward';
    case 'chest':
    case 'guildQuest':
      return 'guild';
    case 'farm':
      return 'farm';
    case 'casino':
      return 'casino';
    case 'start':
      return 'start';
  }
}

/** Familles de sources d'un objet, dans l'ordre de `SOURCE_GROUPS`, avec leur nombre. */
function sourceGroups(sources: readonly ItemSource[]): { group: SourceGroup; count: number }[] {
  const counts = new Map<SourceGroup, number>();
  for (const s of sources) counts.set(sourceGroup(s), (counts.get(sourceGroup(s)) ?? 0) + 1);
  return (Object.keys(SOURCE_GROUPS) as SourceGroup[])
    .filter((g) => counts.has(g))
    .map((group) => ({ group, count: counts.get(group)! }));
}
