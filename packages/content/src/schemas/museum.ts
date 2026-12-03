import { z } from 'zod';
import { itemCategorySchema } from './items';
import type { ItemCategory } from './items';
import { menuTitleSchema } from './menu';

/**
 * Musée : une page par catégorie d'objets, où le joueur dépose un exemplaire de chaque objet
 * obtenable ; une page remplie donne pour toujours un bonus d'argent gagné en combat.
 */

/**
 * Page du Musée : les objets obtenables d'une catégorie. `title` absent = titre de la rubrique du
 * Sac ; `moneyPercent` : bonus permanent d'argent gagné en combat quand la page est remplie
 * (0 = aucun).
 */
export const museumPageSchema = z.object({
  category: itemCategorySchema,
  title: menuTitleSchema.optional(),
  moneyPercent: z.number().min(0).max(100),
});

export type MuseumPage = z.infer<typeof museumPageSchema>;

/** Pages du Musée dans l'ordre d'affichage, une catégorie au plus une fois. */
export const museumSettingsSchema = z.object({
  pages: z
    .array(museumPageSchema)
    .refine(
      (pages) => new Set(pages.map((p) => p.category)).size === pages.length,
      'Catégorie en double',
    ),
});

export type MuseumSettings = z.infer<typeof museumSettingsSchema>;

/** Bonus d'une page par défaut. */
export const DEFAULT_MUSEUM_PAGE_PERCENT = 5;

/**
 * Pages par défaut (sans réglage dans l'admin) : pas les objets de quête (rendus à la quête), ni
 * les coffres, ni les objets de forme (gagnés une seule fois), ni les consommables de base (soin,
 * entraînement, élevage, divers).
 */
const DEFAULT_MUSEUM_CATEGORIES: ItemCategory[] = [
  'ball',
  'berry',
  'evolution',
  'endgame',
  'fossil',
  'megaStone',
  'heldItem',
  'artifact',
];

export const DEFAULT_MUSEUM_SETTINGS: MuseumSettings = {
  pages: DEFAULT_MUSEUM_CATEGORIES.map((category) => ({
    category,
    moneyPercent: DEFAULT_MUSEUM_PAGE_PERCENT,
  })),
};
