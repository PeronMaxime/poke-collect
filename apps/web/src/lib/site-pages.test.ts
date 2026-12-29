import { describe, expect, it } from 'vitest';
import home from '../../index.html?raw';
import { renderNotFound, renderPage, renderSitemap } from '../../site-pages-plugin';
import { HOME_PAGE, pageTitle, PRIVACY_PATH, RESET_PASSWORD_PATH, SITE_PAGES } from './site-pages';

/** Une page de la liste, par son adresse. */
const page = (path: string) => SITE_PAGES.find((p) => p.path === path)!;

describe('pages lues par les moteurs de recherche', () => {
  it('index.html annonce le titre et la description de l’accueil', () => {
    expect(home).toContain(`<title>${HOME_PAGE.title}</title>`);
    expect(home.match(/name="description"\s+content="([^"]*)"/)?.[1]).toBe(HOME_PAGE.description);
    expect(home).toContain('<link rel="canonical" href="https://dexpedition.fr/" />');
  });

  it('titres et descriptions tiennent dans un résultat de recherche et sont tous différents', () => {
    for (const p of SITE_PAGES) {
      expect(p.title.length, p.title).toBeLessThanOrEqual(60);
      expect(p.description.length, p.description).toBeLessThanOrEqual(160);
    }
    expect(new Set(SITE_PAGES.map((p) => p.title)).size).toBe(SITE_PAGES.length);
    expect(new Set(SITE_PAGES.map((p) => p.description)).size).toBe(SITE_PAGES.length);
  });

  it('une page indexée a son titre et son adresse de référence, et garde le code du jeu', () => {
    const html = renderPage(home, page(PRIVACY_PATH));
    expect(html).toContain('<title>Politique de confidentialité | Dexpedition</title>');
    expect(html).toContain(
      '<link rel="canonical" href="https://dexpedition.fr/confidentialite" />',
    );
    expect(html).not.toContain('noindex');
    expect(html).not.toContain(HOME_PAGE.title);
    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('type="module"');
  });

  it('une page non indexée le demande, sans adresse de référence', () => {
    const html = renderPage(home, page(RESET_PASSWORD_PATH));
    expect(html).toContain('<meta name="robots" content="noindex" />');
    expect(html).not.toContain('rel="canonical"');
  });

  it('la page introuvable ne charge pas le jeu', () => {
    const html = renderNotFound(home);
    expect(html).toContain('Page introuvable');
    expect(html).toContain('noindex');
    expect(html).not.toContain('type="module"');
    expect(html).not.toContain('id="root"');
  });

  it('le plan du site ne liste que les pages indexées', () => {
    expect(renderSitemap(SITE_PAGES).match(/<loc>[^<]*/g)).toEqual([
      '<loc>https://dexpedition.fr/',
      '<loc>https://dexpedition.fr/mentions-legales',
      '<loc>https://dexpedition.fr/confidentialite',
    ]);
  });

  it('titre de l’onglet : le nom du jeu en partie, sinon celui de la page', () => {
    expect(pageTitle('/', true)).toBe('Dexpedition');
    expect(pageTitle('/', false)).toBe(HOME_PAGE.title);
    expect(pageTitle(PRIVACY_PATH, true)).toBe('Politique de confidentialité | Dexpedition');
  });
});
