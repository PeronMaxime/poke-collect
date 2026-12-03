import { describe, expect, it } from 'vitest';
import { museumMoneyBonus, museumPageOf, museumPageProgress, museumPages } from './museum';
import { NO_CLAIMS, playerBonuses } from './progression';
import { testContext } from './test-helpers';

const ctx = testContext();
const page = (category: string) => museumPages(ctx).find((p) => p.category === category)!;

describe('Musée', () => {
  it('a une page par catégorie réglée, titrée comme la rubrique du Sac', () => {
    const pages = museumPages(ctx);
    expect(pages.map((p) => p.category)).toEqual(ctx.balance.museum.pages.map((p) => p.category));
    expect(page('artifact').title).toBe('Artefacts');
    expect(page('artifact').moneyPercent).toBe(5);
    expect(museumPages(ctx)).toBe(pages); // calculé une fois par contenu
  });

  it('ne demande que les objets obtenables de la catégorie', () => {
    const custom = testContext((c) => {
      c.items.push({ ...c.items.find((i) => i.id === 'nugget')!, id: 'pepite-introuvable' });
      c.balance.museum = { pages: [{ category: 'artifact', title: 'Trésors', moneyPercent: 5 }] };
    });
    const [only] = museumPages(custom);
    expect(only!.title).toBe('Trésors');
    expect(only!.itemIds).toContain('nugget');
    expect(only!.itemIds).not.toContain('pepite-introuvable');
    expect(museumPageOf(custom, 'pepite-introuvable')).toBeUndefined();
    expect(museumPageOf(custom, 'poke-ball')).toBeUndefined(); // pas de page Balls
    expect(museumPageOf(custom, 'nugget')?.category).toBe('artifact');
  });

  it('n’expose pas le Charme Chroma, qui n’agit que dans le sac', () => {
    expect(ctx.item('shiny-charm')?.category).toBe('endgame');
    expect(page('endgame').itemIds.length).toBeGreaterThan(0);
    expect(page('endgame').itemIds).not.toContain('shiny-charm');
    expect(museumPageOf(ctx, 'shiny-charm')).toBeUndefined();
  });

  it('remplit une page quand chacun de ses objets est déposé', () => {
    const artifacts = page('artifact');
    const allButOne = new Set(artifacts.itemIds.slice(1));
    expect(museumPageProgress(artifacts, allButOne)).toEqual({
      deposited: artifacts.itemIds.length - 1,
      total: artifacts.itemIds.length,
      complete: false,
    });
    const all = new Set(artifacts.itemIds);
    expect(museumPageProgress(artifacts, all).complete).toBe(true);
  });

  it('ne remplit jamais une page vide', () => {
    const empty = { category: 'quest' as const, title: 'Vide', moneyPercent: 2, itemIds: [] };
    expect(museumPageProgress(empty, new Set()).complete).toBe(false);
  });

  it('ajoute le bonus d’argent des pages acquises aux bonus permanents', () => {
    expect(museumMoneyBonus(ctx, new Set(['artifact', 'ball']))).toBeCloseTo(0.1);
    expect(museumMoneyBonus(ctx, new Set(['page-retiree']))).toBe(0);
    const claimed = { ...NO_CLAIMS, museumPages: new Set(['artifact']) };
    expect(playerBonuses(ctx, claimed).money).toBeCloseTo(1.05);
    expect(playerBonuses(ctx, NO_CLAIMS).money).toBe(1);
  });
});
