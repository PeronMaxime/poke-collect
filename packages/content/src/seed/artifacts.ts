import type { ItemInput, Rarity } from '../schemas';

/**
 * Artefacts : 24 trésors des souterrains (champignons, perles, pépites, vieilles pièces…), faits
 * pour être vendus ou exposés au Musée (page « Artefacts »). Ils n'ont pas de zone à eux : ils se
 * mêlent aux autres objets des souterrains, d'autant plus profond qu'ils sont précieux
 * (répartition dans `underground.ts`). Même contenu que les migrations des artefacts (0187,
 * répartis par 0189, collection retirée par la migration du Musée), à garder en phase.
 */

/** Un artefact : identifiant PokéAPI (son sprite), nom, prix de vente, rareté, description. */
type ArtifactDef = [id: string, name: string, sellPrice: number, rarity: Rarity, text: string];

const OLD = 'd’une civilisation vieille de plus de 3 000 ans.';

/** Les 8 artefacts les moins chers, au palier 1 des souterrains. */
const RUBBLE: ArtifactDef[] = [
  [
    'polished-mud-ball',
    'Boulette de Boue',
    200,
    'common',
    'Une boulette de boue si bien polie qu’elle brille de mille feux.',
  ],
  [
    'tiny-mushroom',
    'Petit Champi',
    250,
    'common',
    'Un petit champignon assez rare. Il est plutôt populaire auprès de certains gourmets.',
  ],
  [
    'beach-glass',
    'Galet de Verre',
    300,
    'common',
    'Un morceau de verre coloré arrondi par les vagues. Sa texture est légèrement rugueuse.',
  ],
  [
    'silver-leaf',
    'Feuille Argentée',
    500,
    'common',
    'Une feuille argentée mystérieuse. Elle ne semble appartenir à aucun arbre connu.',
  ],
  ['pearl', 'Perle', 1000, 'uncommon', 'Une petite perle qui brille d’une jolie couleur argent.'],
  [
    'stardust',
    'Poussière Étoile',
    1000,
    'uncommon',
    'Du sable rouge ravissant, aux grains très fins.',
  ],
  [
    'gold-leaf',
    'Feuille Dorée',
    1000,
    'uncommon',
    'Une feuille dorée mystérieuse. Elle ne semble appartenir à aucun arbre connu.',
  ],
  ['relic-copper', 'Vieux Sou', 1000, 'uncommon', `Une pièce de cuivre ${OLD}`],
];

/** Les 8 artefacts de prix moyen, au palier 2. */
const VEIN: ArtifactDef[] = [
  [
    'strange-souvenir',
    'Bibelot Bizarre',
    1500,
    'uncommon',
    'Un ornement à l’image d’un Pokémon vénéré depuis des temps immémoriaux dans une contrée lointaine.',
  ],
  [
    'big-mushroom',
    'Gros Champi',
    2500,
    'rare',
    'Un grand champignon assez rare. Il est très populaire auprès de certains gourmets.',
  ],
  ['rare-bone', 'Os Rare', 2500, 'rare', 'Un os d’une grande valeur pour l’archéologie Pokémon.'],
  [
    'star-piece',
    'Morceau d’Étoile',
    3000,
    'rare',
    'Un fragment de gemme qui brille d’un éclat rouge.',
  ],
  [
    'big-pearl',
    'Grande Perle',
    4000,
    'rare',
    'Une grosse perle qui brille d’une jolie couleur argent.',
  ],
  ['nugget', 'Pépite', 5000, 'rare', 'Une pépite d’or pur qui brille d’un éclat magnifique.'],
  ['relic-silver', 'Vieil Écu', 5000, 'rare', `Une pièce d’argent ${OLD}`],
  [
    'balm-mushroom',
    'Champi Suave',
    6250,
    'rare',
    'Un champignon rare qui répand un agréable parfum autour de lui.',
  ],
];

/** Les 8 artefacts les plus chers, au palier 3. */
const HALL: ArtifactDef[] = [
  ['relic-gold', 'Vieux Ducat', 10_000, 'epic', `Une pièce d’or ${OLD}`],
  [
    'pearl-string',
    'Perle Triple',
    15_000,
    'epic',
    'Une grappe de perles brillant d’une jolie couleur argent.',
  ],
  [
    'comet-shard',
    'Morceau Comète',
    15_000,
    'epic',
    'Un fragment de comète, tombé au sol quand elle traversait l’atmosphère.',
  ],
  [
    'big-nugget',
    'Maxi Pépite',
    20_000,
    'epic',
    'Une grosse pépite d’or pur qui brille d’un éclat magnifique.',
  ],
  ['relic-vase', 'Vieux Vase', 50_000, 'legendary', `Un vase ${OLD}`],
  ['relic-band', 'Vieux Bijou', 75_000, 'legendary', `Un bijou ${OLD}`],
  ['relic-statue', 'Vieux Santon', 100_000, 'legendary', `Une statuette ${OLD}`],
  ['relic-crown', 'Vieux Tortil', 150_000, 'legendary', `Une couronne ${OLD}`],
];

/** Les 24 artefacts : seulement à vendre (ou à déposer dans leur collection). */
export const artifactItems: ItemInput[] = [...RUBBLE, ...VEIN, ...HALL].map(
  ([id, name, sellPrice, rarity, text]) => ({
    id,
    name,
    description: `${text} Un artefact des souterrains, à vendre ou à exposer au Musée.`,
    icon: null,
    category: 'artifact',
    rarity,
    sellPrice,
    effects: [],
  }),
);
