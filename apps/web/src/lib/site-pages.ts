/**
 * Les pages du site qui ont leur propre adresse, avec ce qu'en lisent les moteurs de recherche :
 * titre, description, présence dans leurs résultats. Lu par le jeu (titre de l'onglet) et par la
 * construction (`site-pages-plugin.ts` : un fichier HTML par page, `sitemap.xml`). En production,
 * toute adresse absente d'ici répond 404 : une nouvelle page s'ajoute à `SITE_PAGES`.
 */

/** Adresse du site, sans barre finale : les moteurs exigent des adresses complètes. */
export const SITE_ORIGIN = 'https://dexpedition.fr';

/** Mentions légales. */
export const LEGAL_NOTICE_PATH = '/mentions-legales';
/** Politique de confidentialité. */
export const PRIVACY_PATH = '/confidentialite';
/** Page où mène le lien de l'e-mail de réinitialisation du mot de passe. */
export const RESET_PASSWORD_PATH = '/reinitialiser-mot-de-passe';
/** Ancienne adresse de la page des nouveautés : ouvre la popup (liens déjà partagés). */
export const CHANGELOG_PATH = '/nouveautes';

/** Une page du site. */
export interface SitePage {
  path: string;
  /** Titre de l'onglet et du résultat de recherche (60 caractères au plus, sinon coupé). */
  title: string;
  /** Texte sous le titre dans les résultats (160 caractères au plus). */
  description: string;
  /** Proposée aux moteurs de recherche ; sinon elle leur demande de l'ignorer. */
  indexed: boolean;
}

/** L'accueil : mêmes titre et description que ceux écrits dans `index.html`. */
export const HOME_PAGE: SitePage = {
  path: '/',
  title: 'Dexpedition : jeu Pokémon idle gratuit sur navigateur',
  description:
    'Envoie ton équipe en expédition, même jeu fermé, complète ton Pokédex et affronte les Champions. Un jeu de fan gratuit, dans ton navigateur.',
  indexed: true,
};

/** Toutes les pages, l'accueil en tête. */
export const SITE_PAGES: readonly SitePage[] = [
  HOME_PAGE,
  {
    path: LEGAL_NOTICE_PATH,
    title: 'Mentions légales | Dexpedition',
    description:
      'Éditeur, hébergeur et contact de Dexpedition, jeu Pokémon de fan gratuit et non commercial.',
    indexed: true,
  },
  {
    path: PRIVACY_PATH,
    title: 'Politique de confidentialité | Dexpedition',
    description:
      'Les données que Dexpedition collecte, à quoi elles servent, combien de temps elles sont gardées et comment les faire supprimer.',
    indexed: true,
  },
  {
    path: RESET_PASSWORD_PATH,
    title: 'Nouveau mot de passe | Dexpedition',
    description: 'Choisis un nouveau mot de passe pour ton compte Dexpedition.',
    indexed: false,
  },
  {
    path: CHANGELOG_PATH,
    title: 'Nouveautés | Dexpedition',
    description: 'Les dernières mises à jour de Dexpedition.',
    indexed: false,
  },
];

/** Titre de l'onglet : le nom du jeu seul pour un joueur en partie, sinon celui de la page. */
export function pageTitle(pathname: string, playing: boolean): string {
  const page = SITE_PAGES.find((p) => p.path === pathname) ?? HOME_PAGE;
  return page === HOME_PAGE && playing ? 'Dexpedition' : page.title;
}
