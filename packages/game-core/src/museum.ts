import { museumItemIdsByCategory, normalizeBag } from '@poke/content';
import type { GameContent, ItemCategory } from '@poke/content';
import type { GameContext } from './context';

/**
 * Musée : une page par catégorie d'objets réglée dans l'admin (`balance.museum`). Le joueur y
 * dépose un exemplaire de chaque objet obtenable de la catégorie (l'objet quitte le sac pour
 * toujours) ; une page remplie donne un bonus permanent d'argent gagné en combat, acquis même si
 * de nouveaux objets s'y ajoutent ensuite.
 */

/** Page du Musée prête à afficher : titre résolu et objets à déposer, dans l'ordre du contenu. */
export interface MuseumPageView {
  category: ItemCategory;
  title: string;
  /** Bonus d'argent gagné en combat quand la page est remplie, en pourcentage (2 = +2 %). */
  moneyPercent: number;
  itemIds: string[];
}

const pagesCache = new WeakMap<GameContent, MuseumPageView[]>();

/**
 * Pages du Musée dans l'ordre réglé. Une page ne compte que les objets exposables : obtenables en
 * jeu, sans effet qui agit au sac comme le Charme Chroma (`museumItemIdsByCategory`) ; titre
 * absent = titre de la rubrique du Sac. Calculé une fois par version du contenu.
 */
export function museumPages(ctx: GameContext): MuseumPageView[] {
  const cached = pagesCache.get(ctx.content);
  if (cached) return cached;
  const exhibitable = museumItemIdsByCategory(ctx.content);
  const { sectionTitles } = normalizeBag(ctx.balance.bag);
  const pages = ctx.balance.museum.pages.map((page) => ({
    category: page.category,
    title: page.title ?? sectionTitles[page.category],
    moneyPercent: page.moneyPercent,
    itemIds: exhibitable.get(page.category) ?? [],
  }));
  pagesCache.set(ctx.content, pages);
  return pages;
}

/** Page du Musée où se dépose un objet ; undefined si aucune page ne le demande. */
export function museumPageOf(ctx: GameContext, itemId: string): MuseumPageView | undefined {
  return museumPages(ctx).find((p) => p.itemIds.includes(itemId));
}

/**
 * Avancement d'une page : objets déposés parmi les siens. Une page sans objet n'est jamais
 * remplie (elle ne donnerait pas son bonus pour rien).
 */
export function museumPageProgress(
  page: MuseumPageView,
  deposited: ReadonlySet<string>,
): { deposited: number; total: number; complete: boolean } {
  const count = page.itemIds.filter((id) => deposited.has(id)).length;
  const total = page.itemIds.length;
  return { deposited: count, total, complete: total > 0 && count === total };
}

/**
 * Bonus d'argent des pages acquises (`acquired` : catégories), en fraction (0,04 = +4 %). Une page
 * retirée du Musée dans l'admin ne compte plus ; son bonus suit le réglage en vigueur.
 */
export function museumMoneyBonus(ctx: GameContext, acquired: ReadonlySet<string>): number {
  return museumPages(ctx)
    .filter((p) => acquired.has(p.category))
    .reduce((sum, p) => sum + p.moneyPercent / 100, 0);
}
