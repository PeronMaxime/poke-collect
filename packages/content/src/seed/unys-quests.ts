import type { ItemInput, Quest, Trainer } from '../schemas';
import {
  BIRD_REWARD,
  MAJOR_REWARD,
  ROAMER_REWARD,
  catchOf,
  completed,
  defeated,
  expedition,
  find,
  legendary,
  questItem,
  questMon,
  questTrainer,
  reward,
  roamer,
  step,
} from './quests';

/**
 * Quêtes d'Unys, après la Ligue (Goyah) : les 13 légendaires et fabuleux de la région, puis sept
 * quêtes de formes (Boréas, Fulguris et Démétéros Totémiques, Kyurem Noir et Blanc, Keldeo
 * Décidé, les Modules de Genesect). Mêmes briques que `quests.ts` et `sinnoh-quests.ts` : chaque
 * quête a son dresseur de quête, qui n'apparaît qu'à son étape ; les zones de quête s'ouvrent
 * après l'étape indiquée par `QUEST_ZONE_STEPS`.
 *
 * - Boréas et Fulguris sont des fuyards : ils parcourent Unys une fois la quête terminée ;
 *   Démétéros, qui les apaise, demande d'avoir terminé les deux.
 * - Zekrom puis Reshiram finissent à la Tour Dragospire ; Kyurem, après les deux, à la Grotte
 *   Abyssale. Kyurem Noir et Blanc demandent Kyurem et le héros dont il prend la forme.
 * - Keldeo demande les trois mousquetaires (Cobaltium, Terrakium, Viridium).
 * - Un objet de forme ne donne qu'une forme : un Miroir Sacré par force de la nature, un Pointeau
 *   ADN par forme de Kyurem, un Module par forme de Genesect.
 * - Les Modules de Genesect ne donnent rien d'autre que l'Atelier Plasma, zone du palier 3 des
 *   souterrains (au choix avec le Cœur de la Terre) où se trouvent les quatre Modules
 *   (`underground.ts`), comme les appareils de Motisma et les Plaques d'Arceus.
 */

// --- Objets de quête --------------------------------------------------------------------------

export const unysQuestItems: ItemInput[] = [
  questItem(
    'eclat-d-acier',
    'Éclat d’acier',
    'Éclat de métal poli trouvé dans la Grotte Parsemille. Il sonne comme une lame que l’on tire du fourreau.',
    'metal-coat',
  ),
  questItem(
    'roc-de-l-epreuve',
    'Roc de l’épreuve',
    'Pierre fendue d’un coup net sur la Route Victoire. Quelque chose de très fort l’a brisée en passant.',
    'hard-stone',
  ),
  questItem(
    'feuille-d-emeraude',
    'Feuille d’émeraude',
    'Feuille vert vif ramassée dans la Forêt d’Empoigne. Elle est aussi tranchante qu’une épée.',
    'green-shard',
  ),
  questItem(
    'plume-de-tempete',
    'Plume de tempête',
    'Plume verte arrachée par une bourrasque au-dessus du Pont Sagiciel. Elle tourbillonne encore dans la main.',
    'sharp-beak',
  ),
  questItem(
    'eclat-d-orage',
    'Éclat d’orage',
    'Éclat jaune encore chargé d’électricité, tombé du ciel pendant un orage sur la Route 6.',
    'yellow-shard',
  ),
  questItem(
    'graine-d-abondance',
    'Graine d’abondance',
    'Graine dorée que les villageois offraient autrefois au gardien des récoltes. Elle germe même dans le sable.',
    'honey',
  ),
  questItem(
    'galet-noir',
    'Galet Noir',
    'Galet sombre où dormirait le héros de l’idéal. Il est tiède, et grésille parfois d’étincelles.',
    'dark-stone',
  ),
  questItem(
    'galet-blanc',
    'Galet Blanc',
    'Galet clair où dormirait le héros de la vérité. Il est brûlant, et brille faiblement dans le noir.',
    'light-stone',
  ),
  questItem(
    'meteorite-glacee',
    'Météorite glacée',
    'Fragment de la météorite qui a creusé la Grotte Abyssale. Il gèle tout ce qu’il touche.',
    'never-melt-ice',
  ),
  questItem(
    'passe-liberte',
    'Passe Liberté',
    'Billet pour le bateau de l’Île Liberté, au départ des quais de Volucité. Il porte chance, paraît-il.',
    'liberty-pass',
  ),
  questItem(
    'coquille-de-source',
    'Coquille de source',
    'Coquillage repêché dans le Marais de Flocombe. On y entend une eau claire, et le bruit d’une lame.',
    'shoal-shell',
  ),
  questItem(
    'partition-ancienne',
    'Partition ancienne',
    'Partition gravée sur une tablette du Château Enfoui. Sa mélodie, dit-on, fait danser un Pokémon fabuleux.',
    'gram-1',
  ),
  questItem(
    'carte-de-donnees',
    'Carte de données',
    'Carte de la Team Plasma, pleine de plans d’un Pokémon fossile muni d’un canon. Elle mène à un laboratoire abandonné.',
    'data-card-01',
  ),
  // Quêtes de formes
  questItem(
    'reflet-du-vent',
    'Reflet du vent',
    'Éclat de miroir où l’on voit Boréas sous une autre forme, celle d’un oiseau de tempête.',
    'blue-shard',
  ),
  questItem(
    'reflet-de-la-foudre',
    'Reflet de la foudre',
    'Éclat de miroir où l’on voit Fulguris sous une autre forme, celle d’un fauve d’éclairs.',
    'comet-shard',
  ),
  questItem(
    'reflet-de-la-terre',
    'Reflet de la terre',
    'Éclat de miroir où l’on voit Démétéros sous une autre forme, celle d’un tigre des champs.',
    'soft-sand',
  ),
  questItem(
    'ecaille-foudroyante',
    'Écaille foudroyante',
    'Écaille noire tombée de Zekrom, qui crépite d’électricité. L’ADN du héros de l’idéal y est intact.',
    'dragon-scale',
  ),
  questItem(
    'ecaille-ardente',
    'Écaille ardente',
    'Écaille blanche tombée de Reshiram, brûlante au toucher. L’ADN du héros de la vérité y est intact.',
    'dragon-fang',
  ),
  questItem(
    'goutte-de-resolution',
    'Goutte de résolution',
    'Goutte d’eau pure qui ne s’évapore jamais. Elle brille plus fort face à qui ne recule pas.',
    'mystic-water',
  ),
  questItem(
    'piece-de-module',
    'Pièce de module',
    'Rouage d’un des modules que la Team Plasma avait conçus pour le canon de Genesect.',
    'iron-ball',
  ),
];

// --- Objets de forme ----------------------------------------------------------------------------

/** Objet de forme d'Unys : tenu au PC, il change la forme du Pokémon (icône donnée). */
const formItem = (
  id: string,
  name: string,
  description: string,
  formId: number,
  icon: string,
): ItemInput => ({
  id,
  name,
  description,
  icon,
  category: 'formItem',
  rarity: 'legendary',
  sellPrice: null,
  effects: [{ type: 'formChange', formId }],
});

const REVEAL_GLASS = '/api/sprites/items/reveal-glass.png';
const DNA_SPLICERS = '/api/sprites/items/dna-splicers.png';

/** Les quatre Modules de Genesect, à trouver dans l'Atelier Plasma des souterrains. */
export const genesectDrives: ItemInput[] = [
  formItem(
    'douse-drive',
    'Module Aqua',
    'Cassette à glisser dans le canon de Genesect. Tenue par Genesect, elle charge son canon d’eau.',
    110075,
    '/api/sprites/items/douse-drive.png',
  ),
  formItem(
    'shock-drive',
    'Module Choc',
    'Cassette à glisser dans le canon de Genesect. Tenue par Genesect, elle charge son canon d’électricité.',
    110076,
    '/api/sprites/items/shock-drive.png',
  ),
  formItem(
    'burn-drive',
    'Module Pyro',
    'Cassette à glisser dans le canon de Genesect. Tenue par Genesect, elle charge son canon de feu.',
    110077,
    '/api/sprites/items/burn-drive.png',
  ),
  formItem(
    'chill-drive',
    'Module Cryo',
    'Cassette à glisser dans le canon de Genesect. Tenue par Genesect, elle charge son canon de glace.',
    110078,
    '/api/sprites/items/chill-drive.png',
  ),
];

/**
 * Objets de forme d'Unys : un par forme, gagnés en récompense de leur quête, sauf les Modules de
 * Genesect, trouvés dans l'Atelier Plasma des souterrains (`underground.ts`).
 */
export const unysFormItems: ItemInput[] = [
  formItem(
    'miroir-sacre-boreas',
    'Miroir Sacré du vent',
    'Miroir ancien qui reflète la vraie forme des forces de la nature. Tenu par Boréas, il le fait passer en Forme Totémique.',
    10019,
    REVEAL_GLASS,
  ),
  formItem(
    'miroir-sacre-fulguris',
    'Miroir Sacré de la foudre',
    'Miroir ancien qui reflète la vraie forme des forces de la nature. Tenu par Fulguris, il le fait passer en Forme Totémique.',
    10020,
    REVEAL_GLASS,
  ),
  formItem(
    'miroir-sacre-demeteros',
    'Miroir Sacré de la terre',
    'Miroir ancien qui reflète la vraie forme des forces de la nature. Tenu par Démétéros, il le fait passer en Forme Totémique.',
    10021,
    REVEAL_GLASS,
  ),
  formItem(
    'pointeau-adn-noir',
    'Pointeau ADN noir',
    'Pointeau chargé de l’ADN de Zekrom. Tenu par Kyurem, il le fait fusionner en Kyurem Noir.',
    10022,
    DNA_SPLICERS,
  ),
  formItem(
    'pointeau-adn-blanc',
    'Pointeau ADN blanc',
    'Pointeau chargé de l’ADN de Reshiram. Tenu par Kyurem, il le fait fusionner en Kyurem Blanc.',
    10023,
    DNA_SPLICERS,
  ),
  formItem(
    'lame-ointe',
    'Lame Ointe',
    'Le secret de la technique des mousquetaires, gravé sur un rouleau. Tenu par Keldeo, il le fait passer en Forme Décidée.',
    10024,
    '/api/sprites/pokemon/10024.png',
  ),
  ...genesectDrives,
];

// --- Dresseurs de quêtes ------------------------------------------------------------------------

/** Dresseurs des quêtes d'Unys : Pokédex d'Unys, au niveau de Goyah ou au-dessus. */
export const unysQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-cobalion-marius',
    questId: 'cobalion',
    regionId: 'unys',
    zoneId: 'grotte-parsemille',
    order: 149,
    name: 'Marius',
    trainerClass: 'Montagnard',
    spriteName: 'hiker',
    team: [
      questMon(534, 74),
      questMon(530, 75),
      questMon(620, 75),
      questMon(601, 75),
      questMon(589, 76),
      questMon(500, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-terrakion-jade',
    questId: 'terrakion',
    regionId: 'unys',
    zoneId: 'route-victoire-unys',
    order: 150,
    name: 'Jade',
    trainerClass: 'Vétérane',
    spriteName: 'veteranf',
    team: [
      questMon(526, 74),
      questMon(565, 75),
      questMon(558, 75),
      questMon(553, 75),
      questMon(534, 76),
      questMon(503, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-virizion-sylvain',
    questId: 'virizion',
    regionId: 'unys',
    zoneId: 'foret-d-empoigne',
    order: 151,
    name: 'Sylvain',
    trainerClass: 'Pokémon Ranger',
    spriteName: 'pokemonranger',
    team: [
      questMon(497, 74),
      questMon(542, 75),
      questMon(547, 75),
      questMon(549, 75),
      questMon(598, 76),
      questMon(591, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-boreas-ninon',
    questId: 'boreas',
    regionId: 'unys',
    zoneId: 'pont-sagiciel',
    order: 152,
    name: 'Ninon',
    trainerClass: 'Pilote',
    spriteName: 'pilot',
    team: [
      questMon(521, 74),
      questMon(528, 75),
      questMon(581, 75),
      questMon(561, 75),
      questMon(628, 76),
      questMon(567, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-fulguris-gaston',
    questId: 'fulguris',
    regionId: 'unys',
    zoneId: 'route-6-unys',
    order: 153,
    name: 'Gaston',
    trainerClass: 'Scientifique',
    spriteName: 'scientist',
    team: [
      questMon(523, 74),
      questMon(587, 75),
      questMon(596, 75),
      questMon(604, 75),
      questMon(601, 76),
      questMon(618, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-demeteros-albane',
    questId: 'demeteros',
    regionId: 'unys',
    zoneId: 'sanctuaire-abondance',
    order: 154,
    name: 'Albane',
    trainerClass: 'Éleveuse',
    spriteName: 'pokemonbreederf',
    team: [
      questMon(530, 75),
      questMon(553, 75),
      questMon(537, 75),
      questMon(623, 76),
      questMon(618, 76),
      questMon(534, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-zekrom-rood',
    questId: 'zekrom',
    regionId: 'unys',
    zoneId: 'tour-dragospire',
    order: 155,
    name: 'Rood',
    trainerClass: 'Sage de la Team Plasma',
    spriteName: 'rood',
    team: [
      questMon(571, 75),
      questMon(530, 76),
      questMon(609, 76),
      questMon(604, 76),
      questMon(612, 77),
      questMon(635, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-reshiram-zinzolin',
    questId: 'reshiram',
    regionId: 'unys',
    zoneId: 'tour-dragospire',
    order: 156,
    name: 'Zinzolin',
    trainerClass: 'Sage de la Team Plasma',
    spriteName: 'zinzolin',
    team: [
      questMon(584, 75),
      questMon(614, 76),
      questMon(609, 76),
      questMon(500, 76),
      questMon(637, 77),
      questMon(635, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-kyurem-triade',
    questId: 'kyurem',
    regionId: 'unys',
    zoneId: 'grotte-abyssale',
    order: 157,
    name: 'Triade Obscure',
    trainerClass: 'Team Plasma',
    spriteName: 'shadowtriad',
    team: [
      questMon(625, 76),
      questMon(571, 76),
      questMon(630, 77),
      questMon(553, 77),
      questMon(560, 78),
      questMon(635, 79),
    ],
    money: 20_000,
  }),
  questTrainer({
    id: 'quete-victini-sbire',
    questId: 'victini',
    regionId: 'unys',
    zoneId: 'ile-liberte',
    order: 158,
    name: 'Sbire',
    trainerClass: 'Team Plasma',
    spriteName: 'plasmagruntf',
    team: [
      questMon(555, 74),
      questMon(514, 75),
      questMon(609, 75),
      questMon(637, 75),
      questMon(518, 76),
      questMon(500, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-keldeo-lou',
    questId: 'keldeo',
    regionId: 'unys',
    zoneId: 'route-8-unys',
    order: 159,
    name: 'Lou',
    trainerClass: 'Pokémon Ranger',
    spriteName: 'pokemonrangerf',
    team: [
      questMon(503, 74),
      questMon(516, 75),
      questMon(537, 75),
      questMon(593, 75),
      questMon(594, 76),
      questMon(620, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-meloetta-pierrot',
    questId: 'meloetta',
    regionId: 'unys',
    zoneId: 'route-5-unys',
    order: 160,
    name: 'Pierrot',
    trainerClass: 'Clown',
    spriteName: 'harlequin',
    team: [
      questMon(518, 74),
      questMon(576, 75),
      questMon(579, 75),
      questMon(606, 75),
      questMon(573, 76),
      questMon(586, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-genesect-eve',
    questId: 'genesect',
    regionId: 'unys',
    zoneId: 'labo-p2',
    order: 161,
    name: 'Ève',
    trainerClass: 'Scientifique Plasma',
    spriteName: 'scientistf',
    team: [
      questMon(601, 75),
      questMon(596, 76),
      questMon(632, 76),
      questMon(589, 77),
      questMon(617, 77),
      questMon(604, 79),
    ],
    money: 20_000,
  }),
];

/**
 * Boss des quêtes de formes : au-dessus des dresseurs de quêtes des légendaires (N.74 à 79), du
 * niveau 86 au niveau 90, sans légendaire.
 */
export const unysFormQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-boreas-totemique-bianca',
    questId: 'boreas-totemique',
    regionId: 'unys',
    zoneId: 'pont-sagiciel',
    order: 162,
    name: 'Bianca',
    trainerClass: 'Amie d’enfance',
    spriteName: 'bianca',
    team: [
      questMon(518, 86),
      questMon(508, 87),
      questMon(573, 87),
      questMon(586, 88),
      questMon(549, 88),
      questMon(500, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-fulguris-totemique-tcheren',
    questId: 'fulguris-totemique',
    regionId: 'unys',
    zoneId: 'route-6-unys',
    order: 163,
    name: 'Tcheren',
    trainerClass: 'Rival',
    spriteName: 'cheren',
    team: [
      questMon(508, 86),
      questMon(521, 87),
      questMon(510, 87),
      questMon(573, 88),
      questMon(512, 88),
      questMon(497, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-demeteros-totemique-fernand',
    questId: 'demeteros-totemique',
    regionId: 'unys',
    zoneId: 'sanctuaire-abondance',
    order: 164,
    name: 'Fernand',
    trainerClass: 'Gardien du sanctuaire',
    spriteName: 'sage',
    team: [
      questMon(537, 86),
      questMon(553, 87),
      questMon(530, 87),
      questMon(623, 88),
      questMon(618, 88),
      questMon(534, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-kyurem-noir-ghetis',
    questId: 'kyurem-noir',
    regionId: 'unys',
    zoneId: 'grotte-abyssale',
    order: 165,
    name: 'Ghetis',
    trainerClass: 'Chef de la Team Plasma',
    spriteName: 'ghetsis',
    team: [
      questMon(563, 86),
      questMon(537, 87),
      questMon(591, 87),
      questMon(625, 88),
      questMon(589, 88),
      questMon(635, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-kyurem-blanc-nikolai',
    questId: 'kyurem-blanc',
    regionId: 'unys',
    zoneId: 'grotte-abyssale',
    order: 166,
    name: 'Nikolaï',
    trainerClass: 'Scientifique Plasma',
    spriteName: 'colress',
    team: [
      questMon(601, 86),
      questMon(604, 87),
      questMon(598, 87),
      questMon(530, 88),
      questMon(589, 88),
      questMon(632, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-keldeo-decide-hiro',
    questId: 'keldeo-decide',
    regionId: 'unys',
    zoneId: 'route-8-unys',
    order: 167,
    name: 'Hiro',
    trainerClass: 'Maître d’armes',
    spriteName: 'blackbelt',
    team: [
      questMon(620, 86),
      questMon(534, 87),
      questMon(539, 87),
      questMon(538, 88),
      questMon(560, 88),
      questMon(500, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-genesect-modules-achille',
    questId: 'genesect-modules',
    regionId: 'unys',
    zoneId: 'labo-p2',
    order: 168,
    name: 'Achille',
    trainerClass: 'Scientifique Plasma',
    spriteName: 'scientist',
    team: [
      questMon(596, 86),
      questMon(609, 87),
      questMon(604, 87),
      questMon(589, 88),
      questMon(617, 88),
      questMon(632, 90),
    ],
    money: 25_000,
  }),
];

// --- Quêtes des légendaires ---------------------------------------------------------------------

const league = defeated('maitre-goyah');
const musketeers = completed('cobalion', 'terrakion', 'virizion');
/** Fabuleux : la récompense de Jirachi. */
const MYTHICAL_REWARD = reward({
  currency: 75_000,
  items: [{ itemId: 'ability-patch', quantity: 1 }],
});
/** Renfort des fabuleux (Victini, Keldeo, Meloetta, Genesect), comme Manaphy ou Shaymin. */
const MYTHICAL_BOOST = { hpMultiplier: 4.5, statMultiplier: 1.15 };

/** Quêtes des légendaires et fabuleux d'Unys, ouvertes après la Ligue. */
export const unysQuests: Quest[] = [
  {
    id: 'cobalion',
    kind: 'legendary',
    order: 0,
    name: 'Le mousquetaire d’acier',
    description:
      'Au fond de la Grotte Parsemille, un Pokémon au corps d’acier veillerait sur les Pokémon d’Unys, comme il l’a fait contre les hommes il y a bien longtemps.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le cœur d’acier',
        'Capture 8 Pokémon Acier à Unys.',
        catchOf(8, 'steel'),
        'Un vieux mineur de Parsemille te raconte qu’un Pokémon bleu, droit comme une épée, garde la grotte depuis toujours.',
      ),
      step(
        'Les éclats d’acier',
        'Trouve 2 Éclats d’acier dans la Grotte Parsemille.',
        find('eclat-d-acier', 2, 'grotte-parsemille', 4),
        'Les éclats tintent l’un contre l’autre comme deux lames. Au fond de la grotte, un regard sévère t’observe.',
      ),
      step(
        'Le mineur de la grotte',
        'Un montagnard protège l’entrée de la chambre secrète et ne la montre qu’aux plus forts : bats Marius (quête) dans la Grotte Parsemille.',
        defeated('quete-cobalion-marius'),
        '« Tu te bats avec droiture. » Marius s’écarte : « Le mousquetaire d’acier ne craint presque rien… sauf le feu. Viens avec des Pokémon qui brûlent. »',
      ),
      step(
        'Le mousquetaire d’acier',
        'Réussis une expédition dans la Grotte Parsemille avec 2 Pokémon Feu de PE 800 ou plus.',
        expedition('grotte-parsemille', {
          memberType: 'fire',
          memberCount: 2,
          minMemberPower: 800,
        }),
        'Cobaltium sort de l’ombre et lève la tête : il ne fuit jamais un défi. Il veut voir si ton équipe mérite sa confiance.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(638, 50, 'guardian')] },
  },
  {
    id: 'terrakion',
    kind: 'legendary',
    order: 1,
    name: 'Le mousquetaire de roc',
    description:
      'Sur la Route Victoire, des rochers énormes sont brisés d’un seul coup, comme par un bélier. Un Pokémon de roc y passerait de temps en temps.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'La force du roc',
        'Capture 8 Pokémon Roche à Unys.',
        catchOf(8, 'rock'),
        'Partout où tu passes, on te parle d’un Pokémon qui défonce les murs pour sauver ceux qui y sont piégés.',
      ),
      step(
        'Le roc fendu',
        'Trouve le Roc de l’épreuve sur la Route Victoire d’Unys.',
        find('roc-de-l-epreuve', 1, 'route-victoire-unys', 4),
        'La pierre est fendue d’un coup net, encore chaude. Une piste de sabots s’enfonce dans la montagne.',
      ),
      step(
        'La vétérane de la Route Victoire',
        'Une vétérane s’entraîne sur la Route Victoire et refuse que l’on dérange le mousquetaire : bats Jade (quête).',
        defeated('quete-terrakion-jade'),
        '« Tu tiens debout, c’est déjà ça. » Jade sourit : « Le mousquetaire de roc fonce sans réfléchir. L’eau finit toujours par user la pierre. »',
      ),
      step(
        'Le mousquetaire de roc',
        'Réussis une expédition sur la Route Victoire d’Unys avec 2 Pokémon Eau de PE 800 ou plus.',
        expedition('route-victoire-unys', {
          memberType: 'water',
          memberCount: 2,
          minMemberPower: 800,
        }),
        'Un rocher vole en éclats : Terrakium se tient derrière, cornes baissées. Il charge, pour voir si tu tiens bon.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(639, 50, 'guardian')] },
  },
  {
    id: 'virizion',
    kind: 'legendary',
    order: 2,
    name: 'Le mousquetaire des prés',
    description:
      'Au cœur de la Forêt d’Empoigne, une silhouette verte file entre les arbres, plus vite que le vent. Les Pokémon de la forêt la suivent partout.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le souffle de la forêt',
        'Capture 8 Pokémon Plante à Unys.',
        catchOf(8, 'grass'),
        'Les Pokémon Plante que tu croises s’inclinent tous vers la Forêt d’Empoigne, comme pour saluer quelqu’un.',
      ),
      step(
        'La feuille d’émeraude',
        'Trouve la Feuille d’émeraude dans la Forêt d’Empoigne, lors d’une expédition lancée de jour.',
        find('feuille-d-emeraude', 1, 'foret-d-empoigne', 4, { timeOfDay: 'day' }),
        'La feuille coupe comme une lame. Au loin, un bruissement léger : quelque chose t’a vu la ramasser.',
      ),
      step(
        'Le ranger de la forêt',
        'Un Pokémon Ranger protège la clairière où se repose le mousquetaire : bats Sylvain (quête) dans la Forêt d’Empoigne.',
        defeated('quete-virizion-sylvain'),
        '« Tu respectes la forêt. » Sylvain range son capteur : « Le mousquetaire des prés est rapide, mais le vent le gêne. Viens avec des Pokémon qui volent. »',
      ),
      step(
        'Le mousquetaire des prés',
        'Réussis une expédition dans la Forêt d’Empoigne avec 2 Pokémon Vol de PE 800 ou plus.',
        expedition('foret-d-empoigne', {
          memberType: 'flying',
          memberCount: 2,
          minMemberPower: 800,
        }),
        'Viridium se pose devant ton équipe sans un bruit, ses cornes comme deux épées. Il attaque le premier, pour tester tes réflexes.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(640, 50, 'guardian')] },
  },
  {
    id: 'boreas',
    kind: 'legendary',
    order: 3,
    name: 'La force du vent',
    description:
      'Des tempêtes soudaines balaient Unys et arrachent les toits. Au cœur de chaque bourrasque, on aperçoit un Pokémon vert qui rit sur un nuage.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le vent se lève',
        'Réussis une expédition au Pont Sagiciel avec 2 Pokémon Vol.',
        expedition('pont-sagiciel', { memberType: 'flying', memberCount: 2 }),
        'Le pont tangue sous une rafale venue de nulle part. Tes Pokémon Vol fixent un nuage qui file à contre-courant.',
      ),
      step(
        'Les plumes de tempête',
        'Trouve 2 Plumes de tempête au Pont Sagiciel, lors d’expéditions lancées sous la pluie.',
        find('plume-de-tempete', 2, 'pont-sagiciel', 4, { weathers: ['rain'] }),
        'Les plumes tourbillonnent dans ta main sans jamais s’arrêter. La tempête semble te suivre.',
      ),
      step(
        'La pilote du pont',
        'Une pilote traque la tempête au-dessus du pont pour la photographier, et ne supporte pas qu’on lui vole sa prise : bats Ninon (quête).',
        defeated('quete-boreas-ninon'),
        '« Il est plus rapide que mon avion… » Ninon soupire : « Il adore les défis. Montre-lui une équipe solide, il viendra voir de plus près. »',
      ),
      step(
        'Dans l’œil de la tempête',
        'Réussis une expédition au Pont Sagiciel avec 3 Pokémon de PE 700 ou plus.',
        expedition('pont-sagiciel', { memberCount: 3, minMemberPower: 700 }),
        'Boréas plonge du nuage, fait trois tours autour de ton équipe en riant… et repart dans une bourrasque. Il parcourt désormais Unys.',
      ),
    ],
    rewards: { ...ROAMER_REWARD, pokemon: [roamer(641, 50)] },
  },
  {
    id: 'fulguris',
    kind: 'legendary',
    order: 4,
    name: 'La force de la foudre',
    description:
      'La foudre tombe sans cesse sur la Route 6, même par temps clair. Les anciens disent qu’un Pokémon bleu s’amuse à la lancer depuis son nuage.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le ciel électrique',
        'Réussis une expédition sur la Route 6, lancée sous la pluie, avec 2 Pokémon Électrik.',
        expedition('route-6-unys', { memberType: 'electric', memberCount: 2, weathers: ['rain'] }),
        'Tes Pokémon Électrik se hérissent : la foudre tombe trois fois au même endroit, juste devant eux.',
      ),
      step(
        'Les éclats d’orage',
        'Trouve 2 Éclats d’orage sur la Route 6, lors d’expéditions lancées sous la pluie.',
        find('eclat-d-orage', 2, 'route-6-unys', 4, { weathers: ['rain'] }),
        'Les éclats grésillent encore. Là-haut, un nuage sombre ne te quitte plus des yeux.',
      ),
      step(
        'Le scientifique de la foudre',
        'Un scientifique mesure les orages de la Route 6 et veut capturer leur auteur pour ses expériences : bats Gaston (quête).',
        defeated('quete-fulguris-gaston'),
        '« Mes appareils ont grillé, encore… » Gaston hausse les épaules : « Il ne vient que lorsqu’il pleut. Et il aime qu’on lui résiste. »',
      ),
      step(
        'Sous l’orage',
        'Réussis une expédition sur la Route 6, lancée sous la pluie, avec 3 Pokémon de PE 800 ou plus.',
        expedition('route-6-unys', { memberCount: 3, minMemberPower: 800, weathers: ['rain'] }),
        'Fulguris descend en ricanant, frappe le sol d’un éclair… et remonte aussitôt dans son nuage. Il parcourt désormais Unys.',
      ),
    ],
    rewards: { ...ROAMER_REWARD, pokemon: [roamer(642, 50)] },
  },
  {
    id: 'demeteros',
    kind: 'legendary',
    order: 5,
    name: 'La force de la terre',
    description:
      'Boréas et Fulguris se disputent dans le ciel d’Unys. Les villageois de l’Abondance se souviennent qu’un troisième Pokémon, gardien des récoltes, les avait jadis apaisés.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('boreas', 'fulguris'),
    steps: [
      step(
        'La terre nourricière',
        'Capture 8 Pokémon Sol à Unys.',
        catchOf(8, 'ground'),
        'Une vieille dame t’explique qu’autrefois, on offrait une graine au gardien du sanctuaire pour qu’il calme les tempêtes.',
      ),
      step(
        'La graine d’abondance',
        'Trouve la Graine d’abondance sur la Route 6, lors d’une expédition lancée sous un grand soleil.',
        find('graine-d-abondance', 1, 'route-6-unys', 4, { weathers: ['sun'] }),
        'La graine germe au creux de ta main. Le chemin du Sanctuaire de l’Abondance, envahi de ronces, s’ouvre devant toi.',
      ),
      step(
        'Les champs du sanctuaire',
        'Capture 6 Pokémon Plante au Sanctuaire de l’Abondance.',
        catchOf(6, 'grass', 'sanctuaire-abondance'),
        'Les champs refleurissent à vue d’œil. Au centre du sanctuaire, la terre tremble doucement, comme si quelqu’un respirait dessous.',
      ),
      step(
        'L’éleveuse des champs',
        'Une éleveuse garde le sanctuaire et refuse qu’on dérange son gardien : bats Albane (quête).',
        defeated('quete-demeteros-albane'),
        '« Tu as fait refleurir les champs, merci. » Albane te tend un panier : « Le gardien est fait de terre et de vent. L’eau le fera venir. »',
      ),
      step(
        'Le gardien des récoltes',
        'Réussis une expédition au Sanctuaire de l’Abondance avec 2 Pokémon Eau de PE 900 ou plus.',
        expedition('sanctuaire-abondance', {
          memberType: 'water',
          memberCount: 2,
          minMemberPower: 900,
        }),
        'Démétéros surgit d’un nuage au ras des champs, et les deux autres forces de la nature se taisent au loin. Il te jauge, puis attaque.',
      ),
    ],
    rewards: {
      ...BIRD_REWARD,
      pokemon: [legendary(645, 70, 'guardian', { level: 75, hpMultiplier: 6 })],
    },
  },
  {
    id: 'zekrom',
    kind: 'legendary',
    order: 6,
    name: 'Le héros de l’idéal',
    description:
      'La Team Plasma cherche un galet sombre où dormirait l’un des deux dragons fondateurs d’Unys, celui qui protège les idéaux.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'L’orage des idéaux',
        'Capture 8 Pokémon Électrik à Unys.',
        catchOf(8, 'electric'),
        'Un vieux sage te parle de deux frères qui se disputaient la vérité et l’idéal, et du dragon noir qui a pris le parti du cadet.',
      ),
      step(
        'Le Galet Noir',
        'Trouve le Galet Noir au Château Enfoui, lors d’une expédition lancée de nuit.',
        find('galet-noir', 1, 'chateau-enfoui', 4, { timeOfDay: 'night' }),
        'Le galet grésille d’étincelles. Il tire ta main vers le nord, vers la plus vieille tour d’Unys.',
      ),
      step(
        'Les marches de la tour',
        'Réussis une expédition à la Tour Dragospire avec 2 Pokémon Dragon.',
        expedition('tour-dragospire', { memberType: 'dragon', memberCount: 2 }),
        'Tout en haut de la tour, un sage de la Team Plasma t’attend devant un autel couvert de fresques.',
      ),
      step(
        'Le sage Rood',
        'Le sage Rood veut éveiller le dragon pour la Team Plasma : bats-le à la Tour Dragospire (quête).',
        defeated('quete-zekrom-rood'),
        '« Le héros t’a peut-être choisi, toi… » Rood recule : « Le dragon noir est fait de foudre. Seule la terre lui résiste. »',
      ),
      step(
        'Le dragon noir',
        'Réussis une expédition à la Tour Dragospire avec 2 Pokémon Sol de PE 1000 ou plus.',
        expedition('tour-dragospire', {
          memberType: 'ground',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Le Galet Noir s’embrase d’éclairs. Zekrom déploie ses ailes au sommet de la tour, et son rugissement fait trembler tout Unys.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(644, 70, 'major')] },
  },
  {
    id: 'reshiram',
    kind: 'legendary',
    order: 7,
    name: 'Le héros de la vérité',
    description:
      'Zekrom éveillé, son frère ennemi s’agite à son tour. Un galet clair, perdu dans le désert, garderait le dragon blanc qui protège la vérité.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('zekrom'),
    steps: [
      step(
        'Le feu de la vérité',
        'Capture 10 Pokémon Feu à Unys.',
        catchOf(10, 'fire'),
        'Le sable du Désert Délassant fond par endroits, en flaques de verre. Quelque chose y brûle sous la surface.',
      ),
      step(
        'Le Galet Blanc',
        'Trouve le Galet Blanc au Désert Délassant, lors d’une expédition lancée sous un grand soleil.',
        find('galet-blanc', 1, 'desert-delassant', 4, { weathers: ['sun'] }),
        'Le galet est brûlant et brille dans le noir. Lui aussi tire ta main vers la Tour Dragospire.',
      ),
      step(
        'Retour à la tour',
        'Réussis une expédition à la Tour Dragospire avec 2 Pokémon Feu.',
        expedition('tour-dragospire', { memberType: 'fire', memberCount: 2 }),
        'Zekrom gronde dans sa Poké Ball. Au sommet, un autre sage de la Team Plasma t’attend, les bras croisés.',
      ),
      step(
        'Le sage Zinzolin',
        'Le sage Zinzolin veut se servir du dragon blanc pour la Team Plasma : bats-le à la Tour Dragospire (quête).',
        defeated('quete-reshiram-zinzolin'),
        '« Brr… Même ce feu ne me réchauffe pas. » Zinzolin s’en va : « Le dragon blanc est fait de flammes. La roche l’étouffe. »',
      ),
      step(
        'Le dragon blanc',
        'Réussis une expédition à la Tour Dragospire avec 2 Pokémon Roche de PE 1000 ou plus.',
        expedition('tour-dragospire', { memberType: 'rock', memberCount: 2, minMemberPower: 1000 }),
        'Le Galet Blanc s’embrase. Reshiram jaillit dans une colonne de flammes blanches : il veut savoir si ta vérité vaut la sienne.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(643, 70, 'major', { level: 75 })] },
  },
  {
    id: 'kyurem',
    kind: 'legendary',
    order: 8,
    name: 'Le dragon vide',
    description:
      'Les deux héros réveillés, le froid gagne le nord d’Unys. Au fond d’un cratère gelé dormirait ce qui reste du dragon originel, avant qu’il ne se divise.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('zekrom', 'reshiram'),
    steps: [
      step(
        'Le froid du nord',
        'Capture 10 Pokémon Glace à Unys.',
        catchOf(10, 'ice'),
        'À Flocombe, on n’a jamais vu un hiver pareil. Les anciens parlent d’un monstre de glace qui viendrait la nuit voler les gens.',
      ),
      step(
        'La météorite glacée',
        'Trouve la Météorite glacée au Mont Foré, lors d’une expédition lancée sous la grêle.',
        find('meteorite-glacee', 1, 'mont-fore', 4, { weathers: ['hail'] }),
        'Le fragment gèle tout ce qu’il touche. Il vient d’un cratère au nord-est : la Grotte Abyssale t’est ouverte.',
      ),
      step(
        'La forêt gelée',
        'Capture 6 Pokémon Glace dans la Grotte Abyssale.',
        catchOf(6, 'ice', 'grotte-abyssale'),
        'Au fond du cratère, la forêt est figée dans la glace. Des ombres masquées de la Team Plasma s’y déplacent sans bruit.',
      ),
      step(
        'La Triade Obscure',
        'Les trois ombres de la Team Plasma gardent la grotte pour leur maître : bats la Triade Obscure (quête) dans la Grotte Abyssale.',
        defeated('quete-kyurem-triade'),
        '« Nous ne faisons qu’obéir. » La Triade disparaît d’un bond : « Le dragon vide a perdu sa moitié. Le métal froid ne le craint pas. »',
      ),
      step(
        'Le dragon vide',
        'Réussis une expédition dans la Grotte Abyssale avec 2 Pokémon Acier de PE 1000 ou plus.',
        expedition('grotte-abyssale', {
          memberType: 'steel',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Le cratère se couvre de givre. Kyurem sort de la glace, une moitié de lui-même manquante : il veut reprendre ce qu’on lui a pris.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(646, 70, 'major', { level: 75 })] },
  },
  {
    id: 'victini',
    kind: 'legendary',
    order: 9,
    name: 'Le Pokémon de la victoire',
    description:
      'Sur l’Île Liberté, au large de Volucité, un Pokémon porterait chance à tous ceux qu’il croise. La Team Plasma voudrait le garder pour elle.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'La flamme de la victoire',
        'Capture 10 Pokémon Feu à Unys.',
        catchOf(10, 'fire'),
        'Depuis quelques jours, tous les dresseurs de Volucité gagnent leurs combats. Ils parlent d’une petite flamme vue près du port.',
      ),
      step(
        'Le Passe Liberté',
        'Trouve le Passe Liberté aux Quais de Volucité, lors d’une expédition lancée de jour.',
        find('passe-liberte', 1, 'quais-volucite', 4, { timeOfDay: 'day' }),
        'Le billet est encore valable. Le bateau pour l’Île Liberté part à l’heure : l’île t’est ouverte.',
      ),
      step(
        'Le phare de l’île',
        'Capture 5 Pokémon à l’Île Liberté.',
        catchOf(5, null, 'ile-liberte'),
        'Sous le phare, une porte cachée descend vers les sous-sols. Une sbire de la Team Plasma la garde.',
      ),
      step(
        'La sbire du phare',
        'Une sbire de la Team Plasma veut emmener le Pokémon de la victoire : bats-la à l’Île Liberté (quête).',
        defeated('quete-victini-sbire'),
        '« Il nous aurait rendus invincibles… » La sbire s’enfuit : « Il n’aime que ceux qui s’amusent. Et les Pokémon Spectre le font rire. »',
      ),
      step(
        'Le Pokémon de la victoire',
        'Réussis une expédition à l’Île Liberté avec 2 Pokémon Spectre de PE 900 ou plus.',
        expedition('ile-liberte', { memberType: 'ghost', memberCount: 2, minMemberPower: 900 }),
        'Victini sort du sous-sol en faisant le V de la victoire. Il veut jouer : à toi de lui montrer qui gagne.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(494, 50, 'mythical', MYTHICAL_BOOST)] },
  },
  {
    id: 'keldeo',
    kind: 'legendary',
    order: 10,
    name: 'Le jeune mousquetaire',
    description:
      'Cobaltium, Terrakium et Viridium ont repris la route. Un jeune Pokémon les suivrait de loin, dans l’espoir de devenir l’un des leurs.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: musketeers,
    steps: [
      step(
        'Les trois mousquetaires',
        'Réussis une expédition sur la Route 8 avec Cobaltium, Terrakium et Viridium dans l’équipe.',
        expedition('route-8-unys', { speciesIds: [638, 639, 640] }),
        'Les trois mousquetaires s’arrêtent au bord du marais. Dans les roseaux, un petit Pokémon les regarde avec des yeux brillants.',
      ),
      step(
        'Les coquilles de source',
        'Trouve 3 Coquilles de source sur la Route 8, lors d’expéditions lancées sous la pluie.',
        find('coquille-de-source', 3, 'route-8-unys', 4, { weathers: ['rain'] }),
        'Dans chaque coquille, on entend une eau claire et le sifflement d’une lame. Le petit Pokémon s’entraîne quelque part.',
      ),
      step(
        'La ranger du marais',
        'Une Pokémon Ranger veille sur le jeune Pokémon et refuse qu’on le brusque : bats Lou (quête) sur la Route 8.',
        defeated('quete-keldeo-lou'),
        '« Il ne veut pas d’un dresseur, il veut un adversaire. » Lou sourit : « Il est fait d’eau et de courage. L’électricité le mettra à l’épreuve. »',
      ),
      step(
        'Le jeune mousquetaire',
        'Réussis une expédition sur la Route 8 avec 2 Pokémon Électrik de PE 900 ou plus.',
        expedition('route-8-unys', { memberType: 'electric', memberCount: 2, minMemberPower: 900 }),
        'Keldeo bondit sur l’eau sans la troubler et pointe sa corne vers ton équipe : il veut prouver qu’il est un vrai mousquetaire.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(647, 50, 'mythical', MYTHICAL_BOOST)] },
  },
  {
    id: 'meloetta',
    kind: 'legendary',
    order: 11,
    name: 'Le chant antique',
    description:
      'Sur la Route 5, les musiciens de rue jurent avoir entendu une voix mêlée à leurs chansons. Personne n’a jamais vu la chanteuse.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'La voix invisible',
        'Réussis une expédition sur la Route 5, lancée de jour, avec 2 Pokémon Psy.',
        expedition('route-5-unys', { memberType: 'psychic', memberCount: 2, timeOfDay: 'day' }),
        'Tes Pokémon Psy fredonnent un air qu’ils n’ont jamais entendu. Il viendrait d’une tablette gravée, au Château Enfoui.',
      ),
      step(
        'La partition ancienne',
        'Trouve la Partition ancienne au Château Enfoui.',
        find('partition-ancienne', 1, 'chateau-enfoui', 4),
        'Les notes sont gravées dans la pierre. Fredonnée à voix haute, la mélodie fait danser le sable autour de toi.',
      ),
      step(
        'Le clown de la Route 5',
        'Un clown joue la même chanson tous les jours sur la Route 5 et veut garder la chanteuse pour son spectacle : bats Pierrot (quête).',
        defeated('quete-meloetta-pierrot'),
        '« Elle ne chante que pour ceux qui l’écoutent vraiment. » Pierrot range son accordéon : « Elle aime la nuit. Et les Pokémon Ténèbres l’intriguent. »',
      ),
      step(
        'La chanteuse',
        'Réussis une expédition sur la Route 5, lancée de nuit, avec 2 Pokémon Ténèbres de PE 900 ou plus.',
        expedition('route-5-unys', {
          memberType: 'dark',
          memberCount: 2,
          minMemberPower: 900,
          timeOfDay: 'night',
        }),
        'Meloetta apparaît au milieu de la route en chantant la partition. Puis elle s’arrête net et se met en garde : la danse commence.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(648, 50, 'mythical', MYTHICAL_BOOST)] },
  },
  {
    id: 'genesect',
    kind: 'legendary',
    order: 12,
    name: 'Le Pokémon ranimé',
    description:
      'La Team Plasma aurait ranimé un Pokémon vieux de 300 millions d’années et lui aurait greffé un canon. Il se cacherait dans un laboratoire abandonné.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Un Pokédex bien rempli',
        'Capture 80 % du Pokédex d’Unys.',
        { type: 'regionDexPercent', regionId: 'unys', percent: 80 },
        'Un chercheur d’Unys a entendu parler de ton Pokédex : il te demande de l’aide pour retrouver un Pokémon disparu.',
      ),
      step(
        'La carte de données',
        'Trouve la Carte de données dans la Grotte Électrolithe.',
        find('carte-de-donnees', 1, 'grotte-electrolithe', 4),
        'La carte contient les plans d’un Pokémon fossile muni d’un canon, et l’adresse d’un laboratoire : le Labo P2 t’est ouvert.',
      ),
      step(
        'Le laboratoire abandonné',
        'Capture 6 Pokémon Insecte au Labo P2.',
        catchOf(6, 'bug', 'labo-p2'),
        'Dans le labo, les cuves sont brisées de l’intérieur. Une scientifique de la Team Plasma t’attend devant la dernière.',
      ),
      step(
        'La scientifique du labo',
        'Une scientifique de la Team Plasma veut reprendre le contrôle du Pokémon : bats Ève (quête) au Labo P2.',
        defeated('quete-genesect-eve'),
        '« Il ne nous obéit plus depuis longtemps… » Ève baisse les yeux : « Son corps d’acier fond sous le feu. Mais ne le sous-estime pas. »',
      ),
      step(
        'Le Pokémon ranimé',
        'Réussis une expédition au Labo P2 avec 2 Pokémon Feu de PE 1000 ou plus.',
        expedition('labo-p2', { memberType: 'fire', memberCount: 2, minMemberPower: 1000 }),
        'Genesect descend du plafond, son canon braqué sur ton équipe. Il ne reconnaît aucun maître… sauf peut-être le plus fort.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(649, 50, 'mythical', MYTHICAL_BOOST)] },
  },
];

// --- Quêtes de formes ---------------------------------------------------------------------------

/** Récompense d'une quête de forme : son ou ses objets de forme, et de l'argent. */
const formReward = (...itemIds: string[]) => ({
  ...reward({ currency: 50_000, items: itemIds.map((itemId) => ({ itemId, quantity: 1 })) }),
  pokemon: [],
});

/** Quêtes de formes d'Unys (après les quêtes légendaires de la région). */
export const unysFormQuests: Quest[] = [
  {
    id: 'boreas-totemique',
    kind: 'form',
    order: 13,
    name: 'Le Miroir Sacré du vent',
    description:
      'Bianca a lu qu’un miroir ancien montrerait la vraie forme des forces de la nature. Elle aimerait bien voir celle de Boréas.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('boreas'),
    steps: [
      step(
        'Le reflet du vent',
        'Réussis une expédition au Pont Sagiciel avec Boréas dans l’équipe.',
        expedition('pont-sagiciel', { speciesIds: [641] }),
        'Dans les flaques du pont, le reflet de Boréas n’est pas le sien : un grand oiseau vert y déploie ses ailes.',
      ),
      step(
        'Les éclats du miroir',
        'Trouve 3 Reflets du vent au Pont Sagiciel, lors d’expéditions lancées sous la pluie.',
        find('reflet-du-vent', 3, 'pont-sagiciel', 4, { weathers: ['rain'] }),
        'Les éclats viennent d’un miroir brisé par une tempête. Bianca les recolle un à un, en tirant la langue.',
      ),
      step(
        'Les oiseaux de la tempête',
        'Capture 10 Pokémon Vol à Unys.',
        catchOf(10, 'flying'),
        'Il manque un dernier morceau. Bianca a vu un oiseau en emporter un vers la Route 10.',
      ),
      step(
        'Le nid de la Route 10',
        'Réussis 2 expéditions sur la Route 10 avec 2 Pokémon Électrik de PE 1000 ou plus.',
        expedition(
          'route-10-unys',
          { memberType: 'electric', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Le dernier éclat brille dans un nid de Vostourno. Bianca t’attend au Pont Sagiciel, le miroir presque entier dans les bras.',
      ),
      step(
        'Bianca',
        'Bianca veut voir si tu mérites le Miroir Sacré : bats-la au Pont Sagiciel (quête).',
        defeated('quete-boreas-totemique-bianca'),
        '« Waouh, tu es vraiment trop fort ! » Bianca te tend le Miroir Sacré : « Fais-le tenir à Boréas, je veux voir ça ! »',
      ),
    ],
    rewards: formReward('miroir-sacre-boreas'),
  },
  {
    id: 'fulguris-totemique',
    kind: 'form',
    order: 14,
    name: 'Le Miroir Sacré de la foudre',
    description:
      'Tcheren, devenu Champion, étudie les légendes d’Unys. Il a retrouvé la trace d’un second miroir, lié à Fulguris.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('fulguris'),
    steps: [
      step(
        'Le reflet de la foudre',
        'Réussis une expédition sur la Route 6 avec Fulguris dans l’équipe.',
        expedition('route-6-unys', { speciesIds: [642] }),
        'Un éclair illumine la route : un instant, l’ombre de Fulguris prend la forme d’un fauve aux crocs électriques.',
      ),
      step(
        'Les éclats du miroir',
        'Trouve 3 Reflets de la foudre sur la Route 6, lors d’expéditions lancées sous la pluie.',
        find('reflet-de-la-foudre', 3, 'route-6-unys', 4, { weathers: ['rain'] }),
        'Les éclats crépitent quand on les rapproche. Tcheren prend des notes : « Il en manque. La foudre les a dispersés. »',
      ),
      step(
        'Le chasseur d’orages',
        'Capture 10 Pokémon Électrik à Unys.',
        catchOf(10, 'electric'),
        'Tes Pokémon Électrik sentent les éclats restants : ils sont sous la terre, dans la Grotte Électrolithe.',
      ),
      step(
        'Sous les pierres flottantes',
        'Réussis 2 expéditions dans la Grotte Électrolithe avec 2 Pokémon Sol de PE 1000 ou plus.',
        expedition(
          'grotte-electrolithe',
          { memberType: 'ground', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Tes Pokémon Sol absorbent les décharges et dégagent les derniers éclats. Tcheren t’attend sur la Route 6.',
      ),
      step(
        'Tcheren',
        'Tcheren veut s’assurer que tu sauras te servir du miroir : bats-le sur la Route 6 (quête).',
        defeated('quete-fulguris-totemique-tcheren'),
        '« Tu progresses toujours plus vite que moi. » Tcheren te tend le Miroir Sacré : « Il est à toi. Fulguris en fera bon usage. »',
      ),
    ],
    rewards: formReward('miroir-sacre-fulguris'),
  },
  {
    id: 'demeteros-totemique',
    kind: 'form',
    order: 15,
    name: 'Le Miroir Sacré de la terre',
    description:
      'Le gardien du Sanctuaire de l’Abondance conserve le troisième miroir, celui qui montre la vraie forme de Démétéros.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('demeteros'),
    steps: [
      step(
        'Le reflet de la terre',
        'Réussis une expédition au Sanctuaire de l’Abondance avec Démétéros dans l’équipe.',
        expedition('sanctuaire-abondance', { speciesIds: [645] }),
        'Dans l’eau de la fontaine du sanctuaire, Démétéros se reflète en grand tigre doré, couché sur les champs.',
      ),
      step(
        'Les éclats du miroir',
        'Trouve 3 Reflets de la terre au Sanctuaire de l’Abondance, lors d’expéditions lancées sous un grand soleil.',
        find('reflet-de-la-terre', 3, 'sanctuaire-abondance', 4, { weathers: ['sun'] }),
        'Les éclats étaient enterrés sous les champs. Le gardien du sanctuaire les reconnaît aussitôt.',
      ),
      step(
        'Les creuseurs',
        'Capture 10 Pokémon Sol à Unys.',
        catchOf(10, 'ground'),
        'Le dernier morceau aurait été emporté dans le Désert Délassant par une tempête de sable.',
      ),
      step(
        'Les dunes',
        'Réussis 2 expéditions au Désert Délassant avec 2 Pokémon Eau de PE 1000 ou plus.',
        expedition(
          'desert-delassant',
          { memberType: 'water', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Tes Pokémon Eau fixent le sable et le dernier éclat apparaît sous une dune. Le gardien t’attend au sanctuaire.',
      ),
      step(
        'Le gardien du sanctuaire',
        'Fernand garde le Miroir Sacré depuis des années et veut juger ta force : bats-le au Sanctuaire de l’Abondance (quête).',
        defeated('quete-demeteros-totemique-fernand'),
        '« Les récoltes seront belles cette année. » Fernand te confie le Miroir Sacré : « Que le gardien des champs montre sa vraie forme. »',
      ),
    ],
    rewards: formReward('miroir-sacre-demeteros'),
  },
  {
    id: 'kyurem-noir',
    kind: 'form',
    order: 16,
    name: 'Le Pointeau ADN noir',
    description:
      'Ghetis, le vrai chef de la Team Plasma, a mis au point un pointeau qui fusionnerait Kyurem avec Zekrom. Il compte s’en servir pour soumettre Unys.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('kyurem', 'zekrom'),
    steps: [
      step(
        'L’appel du héros noir',
        'Réussis une expédition dans la Grotte Abyssale avec Kyurem et Zekrom dans l’équipe.',
        expedition('grotte-abyssale', { speciesIds: [646, 644] }),
        'Kyurem et Zekrom se fixent longuement, puis la glace se couvre d’éclairs : l’un a gardé ce qui manque à l’autre.',
      ),
      step(
        'Les écailles foudroyantes',
        'Trouve 3 Écailles foudroyantes à la Tour Dragospire, lors d’expéditions lancées de nuit.',
        find('ecaille-foudroyante', 3, 'tour-dragospire', 4, { timeOfDay: 'night' }),
        'L’ADN de Zekrom y est intact. Des traces de la Team Plasma mènent jusqu’au cratère.',
      ),
      step(
        'Les dragons d’Unys',
        'Capture 10 Pokémon Dragon à Unys.',
        catchOf(10, 'dragon'),
        'Un sbire repenti te le confirme : Ghetis attend dans la Grotte Abyssale, le pointeau à la main.',
      ),
      step(
        'Le cratère gelé',
        'Réussis 2 expéditions dans la Grotte Abyssale avec 2 Pokémon Combat de PE 1000 ou plus.',
        expedition(
          'grotte-abyssale',
          { memberType: 'fighting', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Tes Pokémon Combat brisent la glace jusqu’au cœur du cratère. Ghetis se retourne lentement.',
      ),
      step(
        'Ghetis',
        'Ghetis veut fusionner Kyurem pour régner sur Unys : bats-le dans la Grotte Abyssale (quête).',
        defeated('quete-kyurem-noir-ghetis'),
        '« Impossible… Un simple dresseur ! » Ghetis laisse tomber le pointeau, qui roule jusqu’à tes pieds. Fais-le tenir à Kyurem.',
      ),
    ],
    rewards: formReward('pointeau-adn-noir'),
  },
  {
    id: 'kyurem-blanc',
    kind: 'form',
    order: 17,
    name: 'Le Pointeau ADN blanc',
    description:
      'Nikolaï, le scientifique de la Team Plasma, a fabriqué un second pointeau, chargé de l’ADN de Reshiram. Il veut voir jusqu’où la science peut pousser un Pokémon.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('kyurem', 'reshiram'),
    steps: [
      step(
        'L’appel du héros blanc',
        'Réussis une expédition dans la Grotte Abyssale avec Kyurem et Reshiram dans l’équipe.',
        expedition('grotte-abyssale', { speciesIds: [646, 643] }),
        'Les flammes de Reshiram font fondre la glace autour de Kyurem, qui les regarde comme un souvenir.',
      ),
      step(
        'Les écailles ardentes',
        'Trouve 3 Écailles ardentes au Désert Délassant, lors d’expéditions lancées sous un grand soleil.',
        find('ecaille-ardente', 3, 'desert-delassant', 4, { weathers: ['sun'] }),
        'L’ADN de Reshiram y est intact. Nikolaï en a prélevé d’autres : ses traces partent vers le nord.',
      ),
      step(
        'Les glaces éternelles',
        'Capture 10 Pokémon Glace à Unys.',
        catchOf(10, 'ice'),
        'Un ouvrier du Mont Foré a vu passer un homme en blouse, avec un appareil qui fumait de froid.',
      ),
      step(
        'Les galeries du Mont Foré',
        'Réussis 2 expéditions au Mont Foré avec 2 Pokémon Acier de PE 1000 ou plus.',
        expedition('mont-fore', { memberType: 'steel', memberCount: 2, minMemberPower: 1000 }, 2),
        'Dans une galerie, un laboratoire de fortune et un mot : « Expérience finale à la Grotte Abyssale. »',
      ),
      step(
        'Nikolaï',
        'Nikolaï veut tester son pointeau sur Kyurem : bats-le dans la Grotte Abyssale (quête).',
        defeated('quete-kyurem-blanc-nikolai'),
        '« Fascinant ! Ta force dépasse mes calculs. » Nikolaï te remet le pointeau : « Fais-le tenir à Kyurem, et dis-moi ce que tu vois. »',
      ),
    ],
    rewards: formReward('pointeau-adn-blanc'),
  },
  {
    id: 'keldeo-decide',
    kind: 'form',
    order: 18,
    name: 'La Lame Ointe',
    description:
      'Keldeo voudrait maîtriser la technique secrète des mousquetaires. Un maître d’armes de la Route 8 en connaîtrait le secret.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('keldeo'),
    steps: [
      step(
        'La détermination',
        'Réussis une expédition sur la Route 8 avec Keldeo dans l’équipe.',
        expedition('route-8-unys', { speciesIds: [647] }),
        'Keldeo s’entraîne seul face au marais, encore et encore. Sa corne brille, mais la lame ne vient pas.',
      ),
      step(
        'Les gouttes de résolution',
        'Trouve 3 Gouttes de résolution sur la Route 8, lors d’expéditions lancées sous la pluie.',
        find('goutte-de-resolution', 3, 'route-8-unys', 4, { weathers: ['rain'] }),
        'Les gouttes brillent plus fort quand Keldeo les approche. Un vieil homme t’observe depuis la rive.',
      ),
      step(
        'L’école du combat',
        'Capture 10 Pokémon Combat à Unys.',
        catchOf(10, 'fighting'),
        '« Pas mal, pas mal. » Le vieil homme se lève : « Avant de lui transmettre quoi que ce soit, je veux voir tes Pokémon sur la Route Victoire. »',
      ),
      step(
        'L’épreuve de la Route Victoire',
        'Réussis 2 expéditions sur la Route Victoire d’Unys avec 2 Pokémon Combat de PE 1000 ou plus.',
        expedition(
          'route-victoire-unys',
          { memberType: 'fighting', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Tes Pokémon reviennent épuisés mais fiers. Hiro t’attend sur la Route 8, un rouleau à la main.',
      ),
      step(
        'Le maître d’armes',
        'Hiro ne transmet la technique qu’à ceux qui l’ont vaincu : bats-le sur la Route 8 (quête).',
        defeated('quete-keldeo-decide-hiro'),
        '« Voilà une vraie résolution. » Hiro te confie le rouleau de la Lame Ointe : « Donne-le à Keldeo. Il est prêt. »',
      ),
    ],
    rewards: formReward('lame-ointe'),
  },
  {
    id: 'genesect-modules',
    kind: 'form',
    order: 19,
    name: 'Les Modules de Genesect',
    description:
      'La Team Plasma avait conçu quatre modules pour le canon de Genesect. Un de ses scientifiques les garde encore dans un atelier creusé sous Unys : terminer la quête ouvre l’Atelier Plasma des souterrains.',
    image: null,
    regionId: 'unys',
    enabled: true,
    unlock: completed('genesect'),
    steps: [
      step(
        'Le canon vide',
        'Réussis une expédition au Labo P2 avec Genesect dans l’équipe.',
        expedition('labo-p2', { speciesIds: [649] }),
        'Genesect s’arrête devant une armoire fermée et gratte la porte : quatre emplacements vides y portent la forme de son canon.',
      ),
      step(
        'Les pièces de module',
        'Trouve 4 Pièces de module au Labo P2.',
        find('piece-de-module', 4, 'labo-p2', 4),
        'Chaque pièce porte un symbole : une goutte, un éclair, une flamme, un flocon. Il faut quelqu’un pour les assembler.',
      ),
      step(
        'L’acier d’Unys',
        'Capture 10 Pokémon Acier à Unys.',
        catchOf(10, 'steel'),
        'Un ouvrier t’explique que les pièces ont été usinées avec des Pokémon de la Grotte Électrolithe.',
      ),
      step(
        'L’atelier caché',
        'Réussis 2 expéditions dans la Grotte Électrolithe avec 2 Pokémon Feu de PE 1000 ou plus.',
        expedition(
          'grotte-electrolithe',
          { memberType: 'fire', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Derrière une pierre flottante, un atelier de la Team Plasma, vide. Le scientifique est retourné au Labo P2.',
      ),
      step(
        'Le scientifique Achille',
        'Achille a terminé les quatre modules et refuse de les rendre : bats-le au Labo P2 (quête).',
        defeated('quete-genesect-modules-achille'),
        '« Mon chef-d’œuvre, entre tes mains… » Achille te tend la clé de son atelier, creusé bien plus bas que la Grotte Électrolithe : « Mes quatre modules y sont restés. Au départ d’une fouille dans les souterrains, choisis mon atelier à la place du Cœur de la Terre : fais-en tenir un à Genesect, et son canon changera. »',
      ),
    ],
    // Rien d'autre que l'ouverture de l'Atelier Plasma (les quatre Modules s'y trouvent).
    rewards: { ...reward({}), pokemon: [] },
  },
];
