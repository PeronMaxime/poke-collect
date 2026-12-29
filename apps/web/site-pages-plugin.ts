/**
 * Construction des pages lues par les moteurs de recherche, à partir d'`index.html` et de
 * `SITE_PAGES` : un fichier HTML par adresse (`mentions-legales.html`…, servi par Caddy sans
 * l'extension), la page `404.html` et `sitemap.xml`. Le serveur de développement n'en a pas besoin :
 * il répond `index.html` à toute adresse.
 */
import type { Plugin } from 'vite';
import { HOME_PAGE, SITE_ORIGIN, SITE_PAGES, type SitePage } from './src/lib/site-pages';

/** Remplace l'unique passage qui correspond ; échoue si `index.html` ne l'a plus, ou l'a deux fois. */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  const count = html.match(new RegExp(pattern, 'g'))?.length ?? 0;
  if (count !== 1) throw new Error(`index.html : ${pattern} trouvé ${count} fois au lieu d'une`);
  return html.replace(pattern, () => replacement);
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const CANONICAL = /<link rel="canonical"[^>]*>/;
const NOSCRIPT = /<noscript>[\s\S]*?<\/noscript>/;
const NOINDEX = '<meta name="robots" content="noindex" />';

/** La page `page`, tirée de l'accueil construit `home` (même code, en-tête et texte propres). */
export function renderPage(home: string, page: SitePage): string {
  const title = escapeHtml(page.title);
  const description = escapeHtml(page.description);
  const url = `${SITE_ORIGIN}${page.path}`;
  const replacements: [RegExp, string][] = [
    [/<title>[^<]*<\/title>/, `<title>${title}</title>`],
    [/<meta\s+name="description"[^>]*>/, `<meta name="description" content="${description}" />`],
    [CANONICAL, page.indexed ? `<link rel="canonical" href="${url}" />` : NOINDEX],
    [/<meta\s+property="og:url"[^>]*>/, `<meta property="og:url" content="${url}" />`],
    [/<meta\s+property="og:title"[^>]*>/, `<meta property="og:title" content="${title}" />`],
    [
      /<meta\s+property="og:description"[^>]*>/,
      `<meta property="og:description" content="${description}" />`,
    ],
    [
      NOSCRIPT,
      `<noscript><h1>${title}</h1><p>${description}</p><p>Active JavaScript pour lire cette page.</p></noscript>`,
    ],
  ];
  return replacements.reduce((html, [pattern, value]) => replaceOnce(html, pattern, value), home);
}

/** Page « introuvable » : l'habillage du jeu, sans son code (rien à exécuter, un lien vers l'accueil). */
export function renderNotFound(home: string): string {
  const page = renderPage(home, {
    path: '/404',
    title: 'Page introuvable | Dexpedition',
    description: 'Cette adresse ne mène à aucune page de Dexpedition.',
    indexed: false,
  })
    .replace(/\s*<script type="module"[^>]*><\/script>/g, '')
    .replace(/\s*<link rel="modulepreload"[^>]*>/g, '')
    .replace(NOSCRIPT, '');
  return replaceOnce(
    page,
    /<div id="root"><\/div>/,
    `<main class="grid min-h-screen place-items-center px-4 text-center">
      <div class="card w-full max-w-sm">
        <h1 class="text-2xl font-bold">Page introuvable</h1>
        <p class="mt-3">Cette adresse ne mène nulle part.</p>
        <p class="mt-4"><a href="/" class="btn-primary">Aller au jeu</a></p>
      </div>
    </main>`,
  );
}

/** Plan du site : l'adresse complète de chaque page proposée aux moteurs de recherche. */
export function renderSitemap(pages: readonly SitePage[]): string {
  const urls = pages
    .filter((p) => p.indexed)
    .map((p) => `  <url><loc>${SITE_ORIGIN}${p.path}</loc></url>\n`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('')}</urlset>\n`;
}

/** Extension Vite : ajoute ces fichiers à la construction du jeu. */
export function sitePages(): Plugin {
  return {
    name: 'dexpedition-site-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const index = bundle['index.html'];
        if (index?.type !== 'asset') throw new Error('index.html absent de la construction');
        const home =
          typeof index.source === 'string' ? index.source : new TextDecoder().decode(index.source);
        const emit = (fileName: string, source: string) =>
          this.emitFile({ type: 'asset', fileName, source });
        for (const page of SITE_PAGES) {
          if (page !== HOME_PAGE) emit(`${page.path.slice(1)}.html`, renderPage(home, page));
        }
        emit('404.html', renderNotFound(home));
        emit('sitemap.xml', renderSitemap(SITE_PAGES));
      },
    },
  };
}
