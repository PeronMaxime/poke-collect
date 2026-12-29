import type { ItemInput, Quest, Trainer } from '../schemas';
import {
  MAJOR_REWARD,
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
  step,
} from './quests';

/**
 * Quêtes de Kalos, après la Ligue (Dianthéa) : les 6 légendaires et fabuleux de la région, puis
 * trois quêtes de formes (Hoopa Déchaîné, Floette Éternelle, les formes de Zygarde). Mêmes briques
 * que `quests.ts` et `unys-quests.ts` : chaque quête a son dresseur de quête, qui n'apparaît qu'à
 * son étape ; les zones de quête s'ouvrent après l'étape indiquée par `QUEST_ZONE_STEPS`.
 *
 * - Xerneas au Village Pokémon, puis Yveltal sur la Route Victoire ; Zygarde, après les deux, au
 *   Fond de la Grotte Coda. Pas de fuyard à Kalos.
 * - Un objet de forme ne donne qu'une forme : le Vase Scellé pour Hoopa, la Fleur Éternelle pour
 *   Floette, le Cube de Zygarde pour sa Forme Parfaite.
 * - La quête des formes de Zygarde donne le Cube de Zygarde et ouvre le Nid des Cellules, zone du
 *   palier 3 des souterrains (au choix avec le Cœur de la Terre) où se trouvent les Cellules des
 *   trois autres formes (`underground.ts`), comme les Modules de Genesect.
 */

// --- Objets de quête --------------------------------------------------------------------------

export const kalosQuestItems: ItemInput[] = [
  questItem(
    'eclat-de-ramure',
    'Éclat de ramure',
    'Éclat de corne aux sept couleurs, tombé d’une ramure immense. Les plantes poussent partout où on le pose.',
    'shiny-stone',
  ),
  questItem(
    'plume-de-destruction',
    'Plume de destruction',
    'Plume rouge et noire, froide comme la pierre. L’herbe fane à son contact.',
    'reaper-cloth',
  ),
  questItem(
    'cellule-egaree',
    'Cellule égarée',
    'Petit être vert et gélatineux trouvé dans la Grotte Coda. Il ne pense pas, mais il semble chercher les siens.',
    'sun-stone',
  ),
  questItem(
    'eclat-de-diamant-rose',
    'Éclat de diamant rose',
    'Fragment d’un diamant rose sans le moindre défaut. Il s’éteint un peu plus chaque jour.',
    'star-piece',
  ),
  questItem(
    'anneau-dore',
    'Anneau doré',
    'Anneau d’or qui ne montre pas ce qu’il y a derrière lui, mais un tout autre endroit.',
    'relic-gold',
  ),
  questItem(
    'soupape-fumante',
    'Soupape fumante',
    'Soupape de métal d’où s’échappe encore de la vapeur. Aucune machine de la Centrale n’en utilise de pareille.',
    'iron-ball',
  ),
  // Quêtes de formes
  questItem(
    'fragment-du-sceau',
    'Fragment du sceau',
    'Morceau d’un sceau ancien, couvert de signes. Il murmure quand Hoopa s’en approche.',
    'relic-copper',
  ),
  questItem(
    'petale-eternel',
    'Pétale éternel',
    'Pétale rouge et noir qui n’a pas fané depuis trois mille ans.',
    'red-shard',
  ),
  questItem(
    'cellule-de-zygarde',
    'Cellule de Zygarde',
    'Une des innombrables Cellules qui composent le corps de Zygarde. Ensemble, elles brillent plus fort.',
    'leaf-stone',
  ),
];

// --- Objets de forme ----------------------------------------------------------------------------

/** Objet de forme de Kalos : tenu au PC, il change la forme du Pokémon (icône donnée). */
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

/** Cellules des trois autres formes de Zygarde, à trouver dans le Nid des Cellules des souterrains. */
export const zygardeCells: ItemInput[] = [
  formItem(
    'cellules-zygarde-10',
    'Cellules de Zygarde 10 %',
    'Une poignée de Cellules. Tenues par Zygarde, elles le font passer en Forme 10 %, celle d’un grand chien noir.',
    10181,
    '/api/sprites/pokemon/10181.png',
  ),
  formItem(
    'coeur-rouge-zygarde',
    'Cœur rouge de Zygarde',
    'Un Cœur qui rassemble les Cellules. Tenu par Zygarde, il le fait passer en Forme 10 %, prête au Rassemblement.',
    10118,
    '/api/sprites/pokemon/10181.png',
  ),
  formItem(
    'coeur-bleu-zygarde',
    'Cœur bleu de Zygarde',
    'Un Cœur qui rassemble les Cellules. Tenu par Zygarde, il garde sa Forme 50 %, prête au Rassemblement.',
    10119,
    '/api/sprites/pokemon/718.png',
  ),
];

/**
 * Objets de forme de Kalos : un par forme, gagnés en récompense de leur quête, sauf les Cellules des
 * formes incomplètes de Zygarde, trouvées dans le Nid des Cellules des souterrains.
 */
export const kalosFormItems: ItemInput[] = [
  formItem(
    'vase-scelle',
    'Vase Scellé',
    'Vase où dort la vraie puissance de Hoopa. Tenu par Hoopa, il le fait passer en Hoopa Déchaîné.',
    10086,
    '/api/sprites/items/prison-bottle.png',
  ),
  formItem(
    'fleur-eternelle',
    'Fleur Éternelle',
    'La fleur qu’A.Z. offrit à son compagnon il y a trois mille ans. Tenue par Floette, elle lui donne la forme de Floette Éternelle.',
    10061,
    '/api/sprites/pokemon/10061.png',
  ),
  formItem(
    'cube-zygarde',
    'Cube de Zygarde',
    'Cube où se rassemblent toutes les Cellules d’un Zygarde. Tenu par Zygarde, il le fait passer en Forme Parfaite.',
    10120,
    '/api/sprites/items/zygarde-cube.png',
  ),
  ...zygardeCells,
];

// --- Dresseurs de quêtes ------------------------------------------------------------------------

/** Dresseurs des quêtes de Kalos : Pokédex de Kalos, au niveau de Dianthéa ou au-dessus. */
export const kalosQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-xerneas-brasenie',
    questId: 'xerneas',
    regionId: 'kalos',
    zoneId: 'village-pokemon',
    order: 169,
    name: 'Brasénie',
    trainerClass: 'Scientifique de la Team Flare',
    spriteName: 'bryony',
    team: [
      questMon(660, 75),
      questMon(689, 76),
      questMon(673, 76),
      questMon(691, 76),
      questMon(675, 77),
      questMon(652, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-yveltal-myosotis',
    questId: 'yveltal',
    regionId: 'kalos',
    zoneId: 'route-victoire-kalos',
    order: 170,
    name: 'Myosotis',
    trainerClass: 'Scientifique de la Team Flare',
    spriteName: 'mable',
    team: [
      questMon(668, 75),
      questMon(711, 76),
      questMon(695, 76),
      questMon(687, 76),
      questMon(699, 77),
      questMon(655, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-zygarde-xanthin',
    questId: 'zygarde',
    regionId: 'kalos',
    zoneId: 'fond-grotte-coda',
    order: 171,
    name: 'Xanthin',
    trainerClass: 'Scientifique de la Team Flare',
    spriteName: 'xerosic',
    team: [
      questMon(687, 76),
      questMon(691, 76),
      questMon(695, 77),
      questMon(693, 77),
      questMon(681, 78),
      questMon(706, 79),
    ],
    money: 20_000,
  }),
  questTrainer({
    id: 'quete-diancie-cassandre',
    questId: 'diancie',
    regionId: 'kalos',
    zoneId: 'royaume-des-diamants',
    order: 172,
    name: 'Cassandre',
    trainerClass: 'Voleuse de bijoux',
    spriteName: 'beauty-gen6',
    team: [
      questMon(676, 74),
      questMon(666, 75),
      questMon(683, 75),
      questMon(655, 75),
      questMon(703, 76),
      questMon(671, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-hoopa-zahra',
    questId: 'hoopa',
    regionId: 'kalos',
    zoneId: 'chambre-neant',
    order: 173,
    name: 'Zahra',
    trainerClass: 'Gardienne du vase',
    spriteName: 'psychicf',
    team: [
      questMon(711, 74),
      questMon(678, 75),
      questMon(687, 75),
      questMon(709, 75),
      questMon(681, 76),
      questMon(655, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-volcanion-theodule',
    questId: 'volcanion',
    regionId: 'kalos',
    zoneId: 'vallee-des-geysers',
    order: 174,
    name: 'Théodule',
    trainerClass: 'Ingénieur',
    spriteName: 'worker-gen6',
    team: [
      questMon(663, 75),
      questMon(695, 76),
      questMon(693, 76),
      questMon(697, 77),
      questMon(689, 77),
      questMon(681, 79),
    ],
    money: 20_000,
  }),
];

/**
 * Boss des quêtes de formes : au-dessus des dresseurs de quêtes des légendaires (N.74 à 79), du
 * niveau 86 au niveau 90, sans légendaire.
 */
export const kalosFormQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-hoopa-dechaine-platane',
    questId: 'hoopa-dechaine',
    regionId: 'kalos',
    zoneId: 'chambre-neant',
    order: 175,
    name: 'Platane',
    trainerClass: 'Professeur Pokémon',
    spriteName: 'sycamore',
    team: [
      questMon(652, 86),
      questMon(655, 87),
      questMon(658, 87),
      questMon(671, 88),
      questMon(700, 88),
      questMon(697, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-floette-eternelle-az',
    questId: 'floette-eternelle',
    regionId: 'kalos',
    zoneId: 'route-10-kalos',
    order: 176,
    name: 'A.Z.',
    trainerClass: 'Ancien roi de Kalos',
    spriteName: 'az',
    team: [
      questMon(660, 86),
      questMon(678, 87),
      questMon(709, 87),
      questMon(681, 88),
      questMon(706, 88),
      questMon(671, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-zygarde-formes-serena',
    questId: 'zygarde-formes',
    regionId: 'kalos',
    zoneId: 'fond-grotte-coda',
    order: 177,
    name: 'Serena',
    trainerClass: 'Rivale',
    spriteName: 'serena',
    team: [
      questMon(668, 86),
      questMon(701, 87),
      questMon(715, 87),
      questMon(700, 88),
      questMon(699, 88),
      questMon(655, 90),
    ],
    money: 25_000,
  }),
];

// --- Quêtes des légendaires ---------------------------------------------------------------------

const league = defeated('maitre-dianthea');
/** Fabuleux : la récompense de Jirachi. */
const MYTHICAL_REWARD = reward({
  currency: 75_000,
  items: [{ itemId: 'ability-patch', quantity: 1 }],
});
/** Renfort des fabuleux (Diancie, Hoopa, Volcanion), comme Victini ou Keldeo. */
const MYTHICAL_BOOST = { hpMultiplier: 4.5, statMultiplier: 1.15 };

/** Quêtes des légendaires et fabuleux de Kalos, ouvertes après la Ligue. */
export const kalosQuests: Quest[] = [
  {
    id: 'xerneas',
    kind: 'legendary',
    order: 0,
    name: 'L’arbre de vie',
    description:
      'Au cœur du refuge des Pokémon, un arbre mort depuis huit cents ans se serait remis à bourgeonner. La Team Flare voudrait s’emparer de ce qui y dort.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le souffle de vie',
        'Capture 10 Pokémon Fée à Kalos.',
        catchOf(10, 'fairy'),
        'Les Pokémon Fée que tu croises regardent tous vers l’est, vers un bois dont personne ne revient sans s’être perdu.',
      ),
      step(
        'L’éclat de ramure',
        'Trouve l’Éclat de ramure au Village Pokémon, lors d’une expédition lancée de jour.',
        find('eclat-de-ramure', 1, 'village-pokemon', 4, { timeOfDay: 'day' }),
        'Des fleurs poussent dans la paume de ta main. L’éclat vient d’une ramure immense, bien plus grande que celle d’un Pokémon ordinaire.',
      ),
      step(
        'Les bourgeons du refuge',
        'Réussis une expédition au Village Pokémon avec 2 Pokémon Plante.',
        expedition('village-pokemon', { memberType: 'grass', memberCount: 2 }),
        'Tes Pokémon Plante s’arrêtent au pied d’un arbre gris. Une scientifique en rouge y branche déjà ses machines.',
      ),
      step(
        'La scientifique Brasénie',
        'Une scientifique de la Team Flare veut voler l’énergie de l’arbre : bats Brasénie (quête) au Village Pokémon.',
        defeated('quete-xerneas-brasenie'),
        '« Toute cette vie, gâchée pour des bêtes… » Brasénie remballe ses câbles : « L’arbre ne craint ni le froid ni la nuit. L’acier, en revanche… »',
      ),
      step(
        'L’arbre de vie',
        'Réussis une expédition au Village Pokémon avec 2 Pokémon Acier de PE 1000 ou plus.',
        expedition('village-pokemon', {
          memberType: 'steel',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'L’écorce se fend dans une lumière aux sept couleurs. Xerneas se dresse à la place de l’arbre, et tout le bois refleurit d’un coup.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(716, 70, 'major')] },
  },
  {
    id: 'yveltal',
    kind: 'legendary',
    order: 1,
    name: 'Le cocon de destruction',
    description:
      'Xerneas éveillé, son contraire s’agite. Sous la Route Victoire, les mineurs parlent d’un cocon rouge et noir, froid comme la pierre, autour duquel plus rien ne pousse.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: completed('xerneas'),
    steps: [
      step(
        'Les ailes de la nuit',
        'Capture 10 Pokémon Ténèbres à Kalos.',
        catchOf(10, 'dark'),
        'Les Pokémon Ténèbres que tu croises sont nerveux. Ils évitent tous la Route Victoire, même les plus féroces.',
      ),
      step(
        'La plume de destruction',
        'Trouve la Plume de destruction sur la Route Victoire de Kalos, lors d’une expédition lancée de nuit.',
        find('plume-de-destruction', 1, 'route-victoire-kalos', 4, { timeOfDay: 'night' }),
        'La plume est glacée, et l’herbe fane là où tu la poses. Une piste de fleurs mortes s’enfonce sous la montagne.',
      ),
      step(
        'Au-dessus du gouffre',
        'Réussis une expédition sur la Route Victoire de Kalos avec 2 Pokémon Vol.',
        expedition('route-victoire-kalos', { memberType: 'flying', memberCount: 2 }),
        'Tes Pokémon Vol survolent le gouffre : tout en bas, un cocon bat comme un cœur, entouré de projecteurs.',
      ),
      step(
        'La scientifique Myosotis',
        'Une scientifique de la Team Flare étudie le cocon et compte bien le réveiller elle-même : bats Myosotis (quête) sur la Route Victoire.',
        defeated('quete-yveltal-myosotis'),
        '« Tu ne sais pas ce que tu fais… » Myosotis coupe ses projecteurs : « Il prend la vie de tout ce qui l’approche. Seule la lumière des Pokémon Fée lui fait baisser les ailes. »',
      ),
      step(
        'Le cocon de destruction',
        'Réussis une expédition sur la Route Victoire de Kalos avec 2 Pokémon Fée de PE 1000 ou plus.',
        expedition('route-victoire-kalos', {
          memberType: 'fairy',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Le cocon s’ouvre en deux ailes immenses, et la montagne devient silencieuse. Yveltal pousse un cri qui éteint toutes les lampes.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(717, 70, 'major', { level: 75 })] },
  },
  {
    id: 'zygarde',
    kind: 'legendary',
    order: 2,
    name: 'Le gardien de l’équilibre',
    description:
      'La vie et la destruction réveillées, l’équilibre de Kalos vacille. Au fond de la Grotte Coda, le fantôme vert que fuyaient les mineurs a rouvert les yeux.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: completed('xerneas', 'yveltal'),
    steps: [
      step(
        'L’équilibre rompu',
        'Capture 10 Pokémon Dragon à Kalos.',
        catchOf(10, 'dragon'),
        'Un vieux mineur de Mozheim te raconte qu’un serpent vert surveille Kalos depuis les profondeurs, et qu’il ne sort que si tout menace de s’effondrer.',
      ),
      step(
        'La cellule égarée',
        'Trouve la Cellule égarée dans la Grotte Coda.',
        find('cellule-egaree', 1, 'grotte-coda', 4),
        'La petite créature verte glisse de ta main et file dans une fissure. Derrière, un passage descend : le Fond de la Grotte Coda t’est ouvert.',
      ),
      step(
        'Les profondeurs',
        'Capture 6 Pokémon Dragon au Fond de la Grotte Coda.',
        catchOf(6, 'dragon', 'fond-grotte-coda'),
        'Partout, des lueurs vertes se rassemblent et coulent vers la même salle. Un homme à lunettes rouges t’y attend.',
      ),
      step(
        'Le scientifique Xanthin',
        'Le dernier scientifique de la Team Flare veut enfermer le gardien pour ses expériences : bats Xanthin (quête) au Fond de la Grotte Coda.',
        defeated('quete-zygarde-xanthin'),
        '« Quel dommage, un si beau sujet… » Xanthin s’efface en ricanant : « Le gardien est fait de terre et d’écailles. Le grand froid le ralentit. »',
      ),
      step(
        'Le gardien de l’équilibre',
        'Réussis une expédition au Fond de la Grotte Coda avec 2 Pokémon Glace de PE 1000 ou plus.',
        expedition('fond-grotte-coda', { memberType: 'ice', memberCount: 2, minMemberPower: 1000 }),
        'Les lueurs s’assemblent en un long corps noir et vert. Zygarde te fixe : il veut savoir si tu es une menace pour Kalos.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(718, 70, 'major', { level: 75 })] },
  },
  {
    id: 'diancie',
    kind: 'legendary',
    order: 3,
    name: 'La princesse des diamants',
    description:
      'Dans un royaume caché sous la montagne, un grand diamant s’éteint. Sa princesse serait partie à la surface chercher de l’aide.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Les pierres qui chantent',
        'Capture 10 Pokémon Roche à Kalos.',
        catchOf(10, 'rock'),
        'Les parois de la Grotte Miroitante tintent sur ton passage. Dans un reflet, une petite silhouette rose te regarde, puis disparaît.',
      ),
      step(
        'L’éclat de diamant rose',
        'Trouve 2 Éclats de diamant rose dans la Grotte Miroitante.',
        find('eclat-de-diamant-rose', 2, 'grotte-miroitante', 4),
        'Rapprochés, les deux éclats se rallument et percent un passage dans la roche : le Royaume des Diamants t’est ouvert.',
      ),
      step(
        'Un royaume qui s’éteint',
        'Capture 5 Pokémon au Royaume des Diamants.',
        catchOf(5, null, 'royaume-des-diamants'),
        'Des Strassie te guident jusqu’à une salle immense. Le grand diamant n’y luit presque plus, et quelqu’un est en train de le mesurer.',
      ),
      step(
        'La voleuse de bijoux',
        'Une voleuse de bijoux compte emporter le grand diamant, et la princesse avec : bats Cassandre (quête) au Royaume des Diamants.',
        defeated('quete-diancie-cassandre'),
        '« Tant pis, je me contenterai des vitrines d’Illumis. » Cassandre s’éclipse : « Méfie-toi de la princesse, ses diamants coupent. Il n’y a que l’acier pour les parer. »',
      ),
      step(
        'La princesse des diamants',
        'Réussis une expédition au Royaume des Diamants avec 2 Pokémon Acier de PE 900 ou plus.',
        expedition('royaume-des-diamants', {
          memberType: 'steel',
          memberCount: 2,
          minMemberPower: 900,
        }),
        'Diancie s’avance dans la lumière et serre ses mains : une pluie de diamants jaillit. Elle veut voir si tu sauras protéger son royaume.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(719, 50, 'mythical', MYTHICAL_BOOST)] },
  },
  {
    id: 'hoopa',
    kind: 'legendary',
    order: 4,
    name: 'Le farceur aux anneaux',
    description:
      'Des objets disparaissent aux quatre coins de Kalos, et réapparaissent là où on ne les attend pas. Les victimes ont toutes entendu le même rire.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Un rire dans le vent',
        'Réussis une expédition sur les Routes 3 et 22 avec 2 Pokémon Psy.',
        expedition('route-3-kalos', { memberType: 'psychic', memberCount: 2 }),
        'Ton sac s’est retrouvé en haut d’un arbre. Tes Pokémon Psy fixent la cascade de la Route 22, où quelque chose vient de briller.',
      ),
      step(
        'Les anneaux dorés',
        'Trouve 2 Anneaux dorés à l’Hôtel Désolation, lors d’expéditions lancées de nuit.',
        find('anneau-dore', 2, 'hotel-desolation', 4, { timeOfDay: 'night' }),
        'À travers l’anneau, on voit une grotte vide derrière une cascade. Tu y passes la main, puis le reste : la Chambre Néant t’est ouverte.',
      ),
      step(
        'Le vide habité',
        'Capture 5 Pokémon à la Chambre Néant.',
        catchOf(5, null, 'chambre-neant'),
        'La grotte est vide, puis pleine de Poké Balls, puis vide à nouveau. Une femme soupire dans le noir : elle n’a pas l’air surprise.',
      ),
      step(
        'La gardienne du vase',
        'Une gardienne surveille le farceur depuis des générations et ne veut pas qu’on l’encourage : bats Zahra (quête) à la Chambre Néant.',
        defeated('quete-hoopa-zahra'),
        '« Il t’aime bien, on dirait… » Zahra lève les yeux au ciel : « C’est un esprit farceur. Il ne prend au sérieux que les Pokémon Ténèbres. »',
      ),
      step(
        'Le farceur aux anneaux',
        'Réussis une expédition à la Chambre Néant avec 2 Pokémon Ténèbres de PE 900 ou plus.',
        expedition('chambre-neant', { memberType: 'dark', memberCount: 2, minMemberPower: 900 }),
        'Un anneau s’ouvre sous tes pieds et te dépose au même endroit, à l’envers. Hoopa éclate de rire et lance ses anneaux : il a trouvé quelqu’un avec qui jouer.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(720, 50, 'mythical', MYTHICAL_BOOST)] },
  },
  {
    id: 'volcanion',
    kind: 'legendary',
    order: 5,
    name: 'Le maître de la vapeur',
    description:
      'Des explosions secouent la Steppe d’Illumis, et la Centrale de Kalos n’y est pour rien. Quelqu’un ferait bouillir la terre depuis une vallée effacée des cartes.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Un Pokédex bien rempli',
        'Capture 80 % du Pokédex de Kalos.',
        { type: 'regionDexPercent', regionId: 'kalos', percent: 80 },
        'Impressionné par ton Pokédex, le Prof. Platane te confie un vieux récit : celui d’un Pokémon de feu et d’eau qui aurait fait sauter une montagne.',
      ),
      step(
        'La soupape fumante',
        'Trouve la Soupape fumante sur la Route 13.',
        find('soupape-fumante', 1, 'route-13-kalos', 4),
        'La soupape siffle et tire vers le nord. Derrière un rideau de vapeur, un chemin s’ouvre : la Vallée des Geysers t’est ouverte.',
      ),
      step(
        'La vallée brûlante',
        'Capture 6 Pokémon Feu dans la Vallée des Geysers.',
        catchOf(6, 'fire', 'vallee-des-geysers'),
        'Les Pokémon de la vallée portent d’anciennes cicatrices : ils ont fui les hommes, et quelqu’un les protège. Un ingénieur y a pourtant planté ses tuyaux.',
      ),
      step(
        'L’ingénieur de la vallée',
        'Un ingénieur veut brancher la vallée sur ses machines, quitte à en chasser les Pokémon : bats Théodule (quête) dans la Vallée des Geysers.',
        defeated('quete-volcanion-theodule'),
        '« Toute cette énergie, perdue… » Théodule replie ses plans : « La bête déteste les humains. Elle est pleine d’eau bouillante : le courant y passe très bien. »',
      ),
      step(
        'Le maître de la vapeur',
        'Réussis une expédition dans la Vallée des Geysers avec 2 Pokémon Électrik de PE 1000 ou plus.',
        expedition('vallee-des-geysers', {
          memberType: 'electric',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Les deux bras de Volcanion crachent un nuage brûlant qui cache le ciel. Il ne fait confiance à aucun humain : à toi de lui montrer que tu es différent.',
      ),
    ],
    rewards: { ...MYTHICAL_REWARD, pokemon: [legendary(721, 50, 'mythical', MYTHICAL_BOOST)] },
  },
];

// --- Quêtes de formes ---------------------------------------------------------------------------

/** Récompense d'une quête de forme : son objet de forme, et de l'argent. */
const formReward = (itemId: string) => ({
  ...reward({ currency: 50_000, items: [{ itemId, quantity: 1 }] }),
  pokemon: [],
});

/** Quêtes de formes de Kalos (après les quêtes légendaires de la région). */
export const kalosFormQuests: Quest[] = [
  {
    id: 'hoopa-dechaine',
    kind: 'form',
    order: 6,
    name: 'Le Vase Scellé',
    description:
      'Hoopa n’a pas toujours été si petit. Le Prof. Platane étudie un vase ancien où dormirait la part de sa puissance qu’on lui a retirée.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: completed('hoopa'),
    steps: [
      step(
        'Le murmure du vase',
        'Réussis une expédition à la Chambre Néant avec Hoopa dans l’équipe.',
        expedition('chambre-neant', { speciesIds: [720] }),
        'Hoopa ne rit plus. Sur la paroi, son ombre a six bras et touche le plafond.',
      ),
      step(
        'Les fragments du sceau',
        'Trouve 3 Fragments du sceau à la Chambre Néant, lors d’expéditions lancées de nuit.',
        find('fragment-du-sceau', 3, 'chambre-neant', 4, { timeOfDay: 'night' }),
        'Recollés, les fragments racontent l’histoire d’un géant qui voulait tous les trésors du monde, et d’un vase pour le contenir.',
      ),
      step(
        'Les esprits de Kalos',
        'Capture 10 Pokémon Spectre à Kalos.',
        catchOf(10, 'ghost'),
        'Les esprits se souviennent du géant. Selon eux, le bouchon du vase aurait été caché dans l’Hôtel Désolation.',
      ),
      step(
        'Les chambres vides',
        'Réussis 2 expéditions à l’Hôtel Désolation avec 2 Pokémon Ténèbres de PE 1000 ou plus.',
        expedition(
          'hotel-desolation',
          { memberType: 'dark', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Le bouchon servait de cale-porte dans la chambre 720. Le Prof. Platane t’attend à la Chambre Néant, le vase sous le bras.',
      ),
      step(
        'Le Prof. Platane',
        'Le Prof. Platane ne confiera pas une telle puissance à n’importe qui : bats-le à la Chambre Néant (quête).',
        defeated('quete-hoopa-dechaine-platane'),
        '« Magnifique ! » Le Prof. Platane te tend le Vase Scellé avec précaution : « Fais-le tenir à Hoopa. Et si le ciel se couvre d’anneaux, reprends-le-lui vite. »',
      ),
    ],
    rewards: formReward('vase-scelle'),
  },
  {
    id: 'floette-eternelle',
    kind: 'form',
    order: 7,
    name: 'La Fleur Éternelle',
    description:
      'Un homme immense erre sur les routes de Kalos depuis trois mille ans. Il cherche une fleur, et le Pokémon qui la portait.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: completed('xerneas', 'yveltal'),
    steps: [
      step(
        'Une silhouette sur la route',
        'Réussis une expédition sur la Route 4 avec Floette dans l’équipe.',
        expedition('route-4-kalos', { speciesIds: [670] }),
        'Un homme de trois mètres de haut s’arrête devant ton Floette. Il ouvre la bouche, la referme, et reprend sa route sans un mot.',
      ),
      step(
        'Les pétales éternels',
        'Trouve 3 Pétales éternels sur la Route 4, lors d’expéditions lancées de jour.',
        find('petale-eternel', 3, 'route-4-kalos', 4, { timeOfDay: 'day' }),
        'Ces pétales rouges et noirs ne ressemblent à aucune fleur de Kalos. Ils auraient trois mille ans, et n’ont pas une ride.',
      ),
      step(
        'Les jardins de Kalos',
        'Capture 10 Pokémon Plante à Kalos.',
        catchOf(10, 'grass'),
        'Un jardinier reconnaît la fleur : elle est sculptée au pied des menhirs de Cromlac’h, à côté d’une couronne.',
      ),
      step(
        'La nuit des menhirs',
        'Réussis 2 expéditions sur la Route 10 avec 2 Pokémon Spectre de PE 1000 ou plus.',
        expedition(
          'route-10-kalos',
          { memberType: 'ghost', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Les menhirs sont les tombes des Pokémon d’une guerre oubliée. Le roi qui l’a finie par une arme terrible est assis au milieu d’eux.',
      ),
      step(
        'Le roi errant',
        'A.Z. veut comprendre ce qui te lie à tes Pokémon : bats-le sur la Route 10 (quête).',
        defeated('quete-floette-eternelle-az'),
        '« Merci… Je me sens libéré. » Une lumière descend du ciel jusque dans la main d’A.Z., qui te tend une fleur : « Fais-la tenir à ton Floette. Qu’elle ne serve plus jamais la guerre. »',
      ),
    ],
    rewards: formReward('fleur-eternelle'),
  },
  {
    id: 'zygarde-formes',
    kind: 'form',
    order: 8,
    name: 'Les Cellules de Zygarde',
    description:
      'Zygarde n’est qu’à la moitié de sa puissance : le reste de son corps est éparpillé sous Kalos. Réunir ses Cellules donne sa Forme Parfaite, et ouvre le Nid des Cellules des souterrains, où dorment ses autres formes.',
    image: null,
    regionId: 'kalos',
    enabled: true,
    unlock: completed('zygarde'),
    steps: [
      step(
        'L’appel des Cellules',
        'Réussis une expédition au Fond de la Grotte Coda avec Zygarde dans l’équipe.',
        expedition('fond-grotte-coda', { speciesIds: [718] }),
        'Zygarde s’enroule sur lui-même et émet une lueur. Des centaines de petites lumières lui répondent, très loin sous la roche.',
      ),
      step(
        'Les Cellules éparpillées',
        'Trouve 5 Cellules de Zygarde au Fond de la Grotte Coda.',
        find('cellule-de-zygarde', 5, 'fond-grotte-coda', 4),
        'Les Cellules se blottissent les unes contre les autres. Il en manque encore beaucoup : le sol de Kalos en est plein.',
      ),
      step(
        'Les creuseurs de Kalos',
        'Capture 10 Pokémon Sol à Kalos.',
        catchOf(10, 'ground'),
        'Les Pokémon Sol que tu croises ont tous vu passer les petites lumières. Elles se dirigent vers les menhirs de la Route 10.',
      ),
      step(
        'L’énergie des menhirs',
        'Réussis 2 expéditions sur la Route 10 avec 2 Pokémon Fée de PE 1000 ou plus.',
        expedition(
          'route-10-kalos',
          { memberType: 'fairy', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Les Cellules se détachent des menhirs et te suivent en file. Serena les a remarquées elle aussi : elle t’attend au Fond de la Grotte Coda.',
      ),
      step(
        'Serena',
        'Serena veut s’assurer que tu seras à la hauteur du gardien de Kalos : bats-la au Fond de la Grotte Coda (quête).',
        defeated('quete-zygarde-formes-serena'),
        '« Je savais que ce serait toi. » Serena te tend le Cube de Zygarde : « Fais-le tenir à Zygarde, il prendra sa Forme Parfaite. Ses autres Cellules dorment encore plus bas : au départ d’une fouille dans les souterrains, choisis le Nid des Cellules à la place du Cœur de la Terre. »',
      ),
    ],
    rewards: formReward('cube-zygarde'),
  },
];
