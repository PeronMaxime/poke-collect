import { DEFAULT_BAG_SECTION_TITLES } from '../schemas';
import type { GameContentData, ItemEffectType } from '../schemas';
import type { IntegrityCheck } from './context';
import { obtainableItemIds } from './item-uses';

/**
 * Musée : quels objets il expose, et ses pages, qui doivent avoir des objets à déposer et pas des
 * objets qu'on rend ou qu'on consomme forcément.
 */

/**
 * Effets qui agissent tant que l'objet est au sac (Charme Chroma) : l'exposer retirerait son
 * effet ; un tel objet devrait être marqué non exposable.
 */
const HELD_IN_BAG_EFFECTS: ReadonlySet<ItemEffectType> = new Set(['shinyCharm']);

/**
 * Objets que le Musée peut exposer, groupés par catégorie dans l'ordre du contenu : obtenables en
 * jeu (`obtainableItemIds`) et exposables (`item.museum`).
 */
export function museumItemIdsByCategory(content: GameContentData): Map<string, string[]> {
  const obtainable = obtainableItemIds(content);
  const byCategory = new Map<string, string[]>();
  for (const item of content.items) {
    if (!obtainable.has(item.id) || !item.museum) continue;
    byCategory.set(item.category, [...(byCategory.get(item.category) ?? []), item.id]);
  }
  return byCategory;
}

/**
 * Catégories qu'une page du Musée ne devrait pas exposer : le joueur ne garde pas ces objets (quête,
 * coffres), ou ne les gagne qu'une fois et en serait privé pour toujours (objets de forme).
 */
const UNKEPT_CATEGORIES: ReadonlySet<string> = new Set(['quest', 'chest', 'formItem']);

/**
 * Pages du Musée : au moins un objet obtenable, pas d'objets de quête, de coffres ni d'objets de forme ; un objet qui
 * n'agit que dans le sac ne doit pas être exposable.
 */
export function checkMuseum(check: IntegrityCheck): void {
  const { content, balance, add } = check;
  const exhibitable = museumItemIdsByCategory(content);
  for (const page of balance.museum.pages) {
    const title = page.title ?? DEFAULT_BAG_SECTION_TITLES[page.category];
    const count = exhibitable.get(page.category)?.length ?? 0;
    if (count === 0) {
      add(
        'warning',
        'balance',
        null,
        `Musée : la page « ${title} » n’a aucun objet obtenable en jeu (elle ne se remplira jamais)`,
      );
    }
    if (UNKEPT_CATEGORIES.has(page.category)) {
      add(
        'warning',
        'balance',
        null,
        `Musée : la page « ${title} » demande des objets que le joueur rend, ouvre ou ne gagne qu’une fois (objets de quête, coffres, objets de forme)`,
      );
    }
  }
  const pages = new Set<string>(balance.museum.pages.map((p) => p.category));
  for (const item of content.items) {
    if (!item.museum || !pages.has(item.category)) continue;
    if (item.effects.some((e) => HELD_IN_BAG_EFFECTS.has(e.type))) {
      add(
        'warning',
        'item',
        item.id,
        'Exposable au Musée alors que son effet n’agit que dans le sac : l’exposer le retire',
      );
    }
  }
}
