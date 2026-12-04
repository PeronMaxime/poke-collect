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
 * Quêtes de Sinnoh, après la Ligue (Cynthia) : les 14 légendaires et fabuleux de la région, puis
 * six quêtes de formes (Dialga et Palkia Originels, Giratina Originel, Shaymin Céleste, les
 * appareils de Motisma, les Plaques d'Arceus). Mêmes briques que `quests.ts` et `form-quests.ts` :
 * chaque quête a son dresseur de quête, qui n'apparaît qu'à son étape ; les zones de quête
 * s'ouvrent après l'étape indiquée par `QUEST_ZONE_STEPS`.
 *
 * - Créfollet et Cresselia sont des fuyards : ils parcourent Sinnoh une fois la quête terminée.
 * - Dialga ouvre les Colonnes Lances ; Palkia (après Dialga) puis Arceus y finissent aussi.
 * - Regigigas demande d'avoir réveillé les trois colosses de Hoenn.
 * - Les appareils de Motisma ne donnent rien d'autre que le Laboratoire de Charon, zone du palier 2
 *   des souterrains (au choix avec les Profondeurs) où se trouvent les cinq appareils.
 * - Les Plaques d'Arceus (après Arceus) ne donnent rien d'autre que les Strates Originelles, zone
 *   du palier 3 des souterrains (au choix avec le Cœur de la Terre) où se trouvent les 17 Plaques
 *   (`underground.ts`).
 */

// --- Objets de quête --------------------------------------------------------------------------

export const sinnohQuestItems: ItemInput[] = [
  questItem(
    'larme-du-lac',
    'Larme du lac Vérité',
    'Goutte irisée tombée à la surface du lac Vérité. Elle change de couleur selon l’humeur de qui la tient.',
    'pearl',
  ),
  questItem(
    'cristal-du-savoir',
    'Cristal du lac Savoir',
    'Cristal de glace trouvé au bord du lac Savoir. On croit y lire des mots qui s’effacent aussitôt.',
    'snowball',
  ),
  questItem(
    'eclat-de-volonte',
    'Éclat de volonté',
    'Éclat brillant ramassé près du lac Courage. Il se réchauffe dans la main de qui ne renonce jamais.',
    'star-piece',
  ),
  questItem(
    'plume-lune',
    'Plume Lune',
    'Plume argentée qui brille comme un croissant de lune. On dit qu’elle chasse les cauchemars.',
    'lunar-wing',
  ),
  questItem(
    'carte-membre',
    'Carte Membre',
    'Carte d’accès à une chambre de l’hôtel de Joliberges, où l’on rêve d’une île sans lune.',
    'member-card',
  ),
  questItem(
    'pierre-magma',
    'Pierre Magma',
    'Pierre brûlante qui palpite comme un cœur. Elle maintiendrait le volcan en éruption.',
    'magma-stone',
  ),
  questItem(
    'chaine-rouge',
    'Chaîne Rouge',
    'Chaîne forgée par la Team Galaxie avec le pouvoir des trois êtres des lacs. Elle pulse au rythme du temps.',
    'red-chain',
  ),
  questItem(
    'perle-d-espace',
    'Perle d’espace',
    'Perle nacrée qui semble contenir un ciel entier. L’espace se plie autour d’elle.',
    'big-pearl',
  ),
  questItem(
    'eclat-de-distorsion',
    'Éclat de distorsion',
    'Fragment d’un monde à l’envers : les ombres qu’il projette ne suivent pas la lumière.',
    'spooky-plate',
  ),
  questItem(
    'oeuf-mysterieux',
    'Œuf mystérieux',
    'Œuf bleu repêché au large, tiède et lumineux. Il bat doucement, au rythme des vagues.',
    'mystery-egg',
  ),
  questItem(
    'ecaille-coeur',
    'Écaille Cœur',
    'Écaille rose en forme de cœur, que les Pokémon des mers chaudes laissent derrière eux.',
    'heart-scale',
  ),
  questItem(
    'lettre-du-prof',
    'Lettre du Prof. Chen',
    'Lettre d’un vieux professeur de Kanto, qui parle d’un champ de fleurs caché au bout de Sinnoh.',
    'oaks-letter',
  ),
  questItem(
    'flute-azur',
    'Flûte Azur',
    'Flûte au son si pur qu’il ouvrirait un escalier vers le ciel, au sommet des Colonnes Lances.',
    'azure-flute',
  ),
  questItem(
    'fragment-de-plaque',
    'Fragment de plaque',
    'Morceau d’une plaque de pierre gravée, l’une des seize qui auraient formé le corps du Pokémon originel.',
    'meadow-plate',
  ),
  // Quêtes de formes
  questItem(
    'grain-de-temps',
    'Grain de temps',
    'Éclat adamantin qui fait battre plus vite le cœur de Dialga. Il brille de l’éclat de l’origine.',
    'adamant-orb',
  ),
  questItem(
    'goutte-d-espace',
    'Goutte d’espace',
    'Perle d’eau suspendue dans le vide, qui reflète un espace sans limites. Palkia la reconnaîtrait.',
    'lustrous-orb',
  ),
  questItem(
    'ombre-figee',
    'Ombre figée',
    'Une ombre arrachée au Monde Distorsion, qui garde la forme de Giratina dans son vrai monde.',
    'dread-plate',
  ),
  questItem(
    'petale-de-gracidee',
    'Pétale de Gracidée',
    'Pétale d’une fleur de reconnaissance, que l’on offrait autrefois en remerciement.',
    'miracle-seed',
  ),
  questItem(
    'piece-detachee',
    'Pièce détachée',
    'Rouage électrifié trouvé dans un vieil appareil. Un Pokémon farceur y a laissé des étincelles.',
    'magnet',
  ),
  questItem(
    'page-de-carnet',
    'Page de carnet',
    'Page arrachée au carnet d’un montagnard, couverte de plans de galeries qui descendent toujours plus bas.',
    'journal',
  ),
];

// --- Objets de forme ----------------------------------------------------------------------------

/** Objet de forme de Sinnoh : tenu au PC, il change la forme du Pokémon (icône donnée). */
const formItem = (
  id: string,
  name: string,
  description: string,
  formId: number,
  icon: string | null = null,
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

/** Appareil de Motisma : l'icône est le sprite de la forme qu'il donne. */
const appliance = (id: string, name: string, form: string, formId: number): ItemInput =>
  formItem(
    id,
    name,
    `Un appareil du catalogue de Charon. Tenu par Motisma, il le fait passer en forme ${form}.`,
    formId,
    `/api/sprites/pokemon/${formId}.png`,
  );

/** Les cinq appareils de Motisma, à trouver dans le Laboratoire de Charon des souterrains. */
export const motismaAppliances: ItemInput[] = [
  appliance('micro-ondes', 'Micro-ondes', 'Chaleur', 10008),
  appliance('lave-linge', 'Lave-linge', 'Lavage', 10009),
  appliance('refrigerateur', 'Réfrigérateur', 'Froid', 10010),
  appliance('ventilateur', 'Ventilateur', 'Hélice', 10011),
  appliance('tondeuse', 'Tondeuse', 'Tonte', 10012),
];

/**
 * Objets de forme de Sinnoh : un par forme, gagnés en récompense de leur quête, sauf les appareils
 * de Motisma, trouvés dans le Laboratoire de Charon des souterrains (`underground.ts`).
 */
export const sinnohFormItems: ItemInput[] = [
  formItem(
    'adamant-crystal',
    'Globe Adamant',
    'Globe qui brille de l’éclat du temps. Tenu par Dialga, il lui rend sa Forme Originelle.',
    10245,
  ),
  formItem(
    'lustrous-globe',
    'Globe Perlé',
    'Globe qui brille de l’éclat de l’espace. Tenu par Palkia, il lui rend sa Forme Originelle.',
    10246,
  ),
  formItem(
    'griseous-orb',
    'Orbe Platiné',
    'Orbe qui brille de l’éclat du Monde Distorsion. Tenu par Giratina, il le fait passer en Forme Originelle.',
    10007,
  ),
  formItem(
    'gracidea',
    'Gracidée',
    'Fleur que l’on offre pour dire merci. Tenu par Shaymin, il le fait passer en Forme Céleste.',
    10006,
  ),
  ...motismaAppliances,
];

// --- Dresseurs de quêtes ------------------------------------------------------------------------

/** Dresseurs des quêtes de Sinnoh : Pokédex de Sinnoh, au niveau de Cynthia ou au-dessus. */
export const sinnohQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-crefollet-noemie',
    questId: 'crefollet',
    regionId: 'sinnoh',
    zoneId: 'route-201',
    order: 129,
    name: 'Noémie',
    trainerClass: 'Kinésiste',
    spriteName: 'psychicf-gen4',
    team: [
      questMon(437, 74),
      questMon(475, 75),
      questMon(428, 75),
      questMon(407, 75),
      questMon(468, 76),
      questMon(448, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-crehelf-yse',
    questId: 'crehelf',
    regionId: 'sinnoh',
    zoneId: 'routes-216-217',
    order: 130,
    name: 'Ysé',
    trainerClass: 'Topdresseuse',
    spriteName: 'acetrainersnowf',
    team: [
      questMon(460, 75),
      questMon(461, 74),
      questMon(478, 75),
      questMon(437, 75),
      questMon(471, 76),
      questMon(473, 76),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-crefadet-noe',
    questId: 'crefadet',
    regionId: 'sinnoh',
    zoneId: 'route-212',
    order: 131,
    name: 'Noé',
    trainerClass: 'Karatéka',
    spriteName: 'blackbelt-gen4',
    team: [
      questMon(428, 74),
      questMon(454, 75),
      questMon(475, 75),
      questMon(448, 75),
      questMon(392, 76),
      questMon(445, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-cresselia-lison',
    questId: 'cresselia',
    regionId: 'sinnoh',
    zoneId: 'routes-218-220',
    order: 132,
    name: 'Lison',
    trainerClass: 'Demoiselle',
    spriteName: 'lady-gen4',
    team: [
      questMon(421, 74),
      questMon(457, 74),
      questMon(426, 75),
      questMon(478, 75),
      questMon(437, 75),
      questMon(468, 76),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-heatran-cornelius',
    questId: 'heatran',
    regionId: 'sinnoh',
    zoneId: 'mont-abrupt',
    order: 133,
    name: 'Cornélius',
    trainerClass: 'Montagnard',
    spriteName: 'hiker-gen4',
    team: [
      questMon(437, 74),
      questMon(389, 75),
      questMon(450, 75),
      questMon(464, 75),
      questMon(467, 76),
      questMon(392, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-regigigas-gedeon',
    questId: 'regigigas',
    regionId: 'sinnoh',
    zoneId: 'temple-frimapic',
    order: 134,
    name: 'Gédéon',
    trainerClass: 'Ruinémaniac',
    spriteName: 'ruinmaniac-gen3',
    team: [
      questMon(409, 75),
      questMon(476, 75),
      questMon(460, 75),
      questMon(411, 76),
      questMon(464, 76),
      questMon(473, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-manaphy-ludmila',
    questId: 'manaphy',
    regionId: 'sinnoh',
    zoneId: 'route-223',
    order: 135,
    name: 'Ludmila',
    trainerClass: 'Nageuse',
    spriteName: 'swimmerf-gen4',
    team: [
      questMon(400, 74),
      questMon(454, 74),
      questMon(457, 75),
      questMon(423, 75),
      questMon(419, 75),
      questMon(395, 76),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-phione-gildas',
    questId: 'phione',
    regionId: 'sinnoh',
    zoneId: 'routes-218-220',
    order: 136,
    name: 'Gildas',
    trainerClass: 'Pêcheur',
    spriteName: 'fisherman-gen4',
    team: [
      questMon(400, 74),
      questMon(457, 74),
      questMon(423, 74),
      questMon(460, 74),
      questMon(419, 75),
      questMon(395, 75),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-dialga-sirius',
    questId: 'dialga',
    regionId: 'sinnoh',
    zoneId: 'colonnes-lances',
    order: 137,
    name: 'Sirius',
    trainerClass: 'Scientifique Galaxie',
    spriteName: 'scientist-gen4',
    team: [
      questMon(448, 75),
      questMon(411, 76),
      questMon(437, 76),
      questMon(395, 76),
      questMon(462, 77),
      questMon(445, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-palkia-vega',
    questId: 'palkia',
    regionId: 'sinnoh',
    zoneId: 'colonnes-lances',
    order: 138,
    name: 'Véga',
    trainerClass: 'Team Galaxie',
    spriteName: 'galacticgruntf',
    team: [
      questMon(460, 75),
      questMon(457, 75),
      questMon(423, 76),
      questMon(419, 76),
      questMon(395, 77),
      questMon(445, 78),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-giratina-orphee',
    questId: 'giratina',
    regionId: 'sinnoh',
    zoneId: 'monde-distorsion',
    order: 139,
    name: 'Orphée',
    trainerClass: 'Kinésiste',
    spriteName: 'psychic-gen4',
    team: [
      questMon(430, 76),
      questMon(478, 76),
      questMon(426, 77),
      questMon(477, 77),
      questMon(429, 78),
      questMon(442, 79),
    ],
    money: 20_000,
  }),
  questTrainer({
    id: 'quete-darkrai-anselme',
    questId: 'darkrai',
    regionId: 'sinnoh',
    zoneId: 'ile-nouvellune',
    order: 140,
    name: 'Anselme',
    trainerClass: 'Sage',
    spriteName: 'sage',
    team: [
      questMon(435, 75),
      questMon(442, 75),
      questMon(452, 76),
      questMon(461, 76),
      questMon(430, 76),
      questMon(429, 77),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-shaymin-bertille',
    questId: 'shaymin',
    regionId: 'sinnoh',
    zoneId: 'fleur-paradis',
    order: 141,
    name: 'Bertille',
    trainerClass: 'Aromadame',
    spriteName: 'aromalady',
    team: [
      questMon(421, 74),
      questMon(455, 74),
      questMon(470, 75),
      questMon(465, 75),
      questMon(407, 75),
      questMon(389, 76),
    ],
    money: 15_000,
  }),
  questTrainer({
    id: 'quete-arceus-ulysse',
    questId: 'arceus',
    regionId: 'sinnoh',
    zoneId: 'colonnes-lances',
    order: 142,
    name: 'Ulysse',
    trainerClass: 'Mythologue',
    spriteName: 'veteran-gen4',
    team: [
      questMon(448, 79),
      questMon(473, 79),
      questMon(468, 80),
      questMon(464, 80),
      questMon(445, 80),
      questMon(466, 82),
    ],
    money: 20_000,
  }),
];

/**
 * Boss des quêtes de formes : au-dessus des dresseurs de quêtes des légendaires (N.74 à 82), du
 * niveau 86 au niveau 90, sans légendaire.
 */
export const sinnohFormQuestTrainers: Trainer[] = [
  questTrainer({
    id: 'quete-dialga-originel-mars',
    questId: 'dialga-originel',
    regionId: 'sinnoh',
    zoneId: 'colonnes-lances',
    order: 143,
    name: 'Mars',
    trainerClass: 'Commandante Galaxie',
    spriteName: 'mars',
    team: [
      questMon(432, 86),
      questMon(426, 87),
      questMon(437, 87),
      questMon(435, 88),
      questMon(454, 88),
      questMon(462, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-palkia-originel-jupiter',
    questId: 'palkia-originel',
    regionId: 'sinnoh',
    zoneId: 'colonnes-lances',
    order: 144,
    name: 'Jupiter',
    trainerClass: 'Commandante Galaxie',
    spriteName: 'jupiter',
    team: [
      questMon(435, 86),
      questMon(426, 87),
      questMon(437, 87),
      questMon(452, 88),
      questMon(460, 88),
      questMon(419, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-giratina-originel-helio',
    questId: 'giratina-originel',
    regionId: 'sinnoh',
    zoneId: 'monde-distorsion',
    order: 145,
    name: 'Hélio',
    trainerClass: 'Chef de la Team Galaxie',
    spriteName: 'cyrus',
    team: [
      questMon(430, 86),
      questMon(461, 87),
      questMon(452, 87),
      questMon(435, 88),
      questMon(442, 88),
      questMon(445, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-shaymin-celeste-saturne',
    questId: 'shaymin-celeste',
    regionId: 'sinnoh',
    zoneId: 'fleur-paradis',
    order: 146,
    name: 'Saturne',
    trainerClass: 'Commandant Galaxie',
    spriteName: 'saturn',
    team: [
      questMon(454, 86),
      questMon(437, 87),
      questMon(475, 87),
      questMon(407, 88),
      questMon(389, 88),
      questMon(448, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-motisma-charon',
    questId: 'motisma',
    regionId: 'sinnoh',
    zoneId: 'les-eoliennes',
    order: 147,
    name: 'Charon',
    trainerClass: 'Scientifique Galaxie',
    spriteName: 'charon',
    team: [
      questMon(462, 86),
      questMon(474, 87),
      questMon(437, 87),
      questMon(466, 88),
      questMon(405, 88),
      questMon(479, 90),
    ],
    money: 25_000,
  }),
  questTrainer({
    id: 'quete-plaques-basile',
    questId: 'plaques-arceus',
    regionId: 'sinnoh',
    zoneId: 'ruines-bonville',
    order: 148,
    name: 'Basile',
    trainerClass: 'Montagnard',
    spriteName: 'hiker-gen4',
    team: [
      questMon(76, 86),
      questMon(464, 87),
      questMon(450, 87),
      questMon(473, 88),
      questMon(472, 88),
      questMon(445, 90),
    ],
    money: 25_000,
  }),
];

// --- Quêtes des légendaires ---------------------------------------------------------------------

const league = defeated('maitre-cynthia');
const lakes = completed('crehelf', 'crefollet', 'crefadet');
/** Fabuleux : la récompense de Jirachi. */
const MYTHICAL_REWARD = reward({
  currency: 75_000,
  items: [{ itemId: 'ability-patch', quantity: 1 }],
});

/** Quêtes des légendaires et fabuleux de Sinnoh, ouvertes après la Ligue. */
export const sinnohQuests: Quest[] = [
  {
    id: 'crefollet',
    kind: 'legendary',
    order: 0,
    name: 'L’être de l’émotion',
    description:
      'Au lac Vérité, près de Bonaugure, une silhouette rose danse sur l’eau les soirs de calme. Les enfants disent qu’elle rit avec eux.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Un reflet sur le lac',
        'Réussis une expédition sur les Routes 201 et 202, lancée de jour, avec 2 Pokémon Psy.',
        expedition('route-201', { memberType: 'psychic', memberCount: 2, timeOfDay: 'day' }),
        'Tes Pokémon Psy s’arrêtent au bord du lac Vérité, les yeux brillants : quelque chose, sous la surface, leur fait signe.',
      ),
      step(
        'Les larmes du lac',
        'Trouve 2 Larmes du lac Vérité sur les Routes 201 et 202, lors d’expéditions lancées de jour.',
        find('larme-du-lac', 2, 'route-201', 4, { timeOfDay: 'day' }),
        'Chaque goutte change de couleur dans ta main : rose quand tu ris, bleue quand tu doutes. Le lac semble respirer avec toi.',
      ),
      step(
        'La kinésiste du lac',
        'Une kinésiste médite au bord du lac Vérité depuis des jours et refuse qu’on dérange l’être qui y vit : bats Noémie (quête).',
        defeated('quete-crefollet-noemie'),
        '« Tu as du cœur, ça se sent. » Noémie se lève : « Il ne se montre qu’à ceux qui vont bien ensemble. Viens avec un Pokémon qui t’aime vraiment. »',
      ),
      step(
        'Une rencontre joyeuse',
        'Réussis une expédition sur les Routes 201 et 202 avec 3 Pokémon de PE 700 ou plus.',
        expedition('route-201', { memberCount: 3, minMemberPower: 700 }),
        'Créfollet jaillit du lac, fait trois tours autour de ton équipe en riant… et file d’un trait. Il parcourt désormais Sinnoh.',
      ),
    ],
    rewards: { ...ROAMER_REWARD, pokemon: [roamer(481, 50)] },
  },
  {
    id: 'crehelf',
    kind: 'legendary',
    order: 1,
    name: 'L’être du savoir',
    description:
      'Sous les glaces du lac Savoir, près de Frimapic, dormirait un Pokémon capable d’effacer la mémoire de qui croise son regard.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le froid du nord',
        'Capture 8 Pokémon Glace à Sinnoh.',
        catchOf(8, 'ice'),
        'Un vieil homme de Frimapic te raconte qu’on n’ose plus pêcher au lac Savoir : ceux qui y vont oublient pourquoi ils sont venus.',
      ),
      step(
        'Le cristal du savoir',
        'Trouve le Cristal du lac Savoir sur les Routes 216 et 217, lors d’une expédition lancée sous la grêle.',
        find('cristal-du-savoir', 1, 'routes-216-217', 5, { weathers: ['hail'] }),
        'Des mots apparaissent dans le cristal, puis s’effacent : « Ne me regarde pas dans les yeux. » La glace du lac craque au loin.',
      ),
      step(
        'La gardienne des glaces',
        'Une topdresseuse veille sur le lac Savoir et chasse tous les curieux : bats Ysé (quête) sur les Routes 216 et 217.',
        defeated('quete-crehelf-yse'),
        '« Je ne me souviens même plus pourquoi je garde ce lac… » Ysé frissonne : « Il dort au fond. Il faut des esprits forts pour l’éveiller sans tout oublier. »',
      ),
      step(
        'Le réveil du lac',
        'Réussis une expédition sur les Routes 216 et 217 avec 2 Pokémon Psy de PE 800 ou plus.',
        expedition('routes-216-217', {
          memberType: 'psychic',
          memberCount: 2,
          minMemberPower: 800,
        }),
        'La glace se fend. Créhelf s’élève du lac, les yeux clos, et tes Pokémon sentent sa pensée les sonder : il veut savoir ce que tu vaux.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(480, 50, 'guardian')] },
  },
  {
    id: 'crefadet',
    kind: 'legendary',
    order: 2,
    name: 'L’être de la volonté',
    description:
      'Au lac Courage, près de Verchamps, une lueur bleue passe parfois sous l’eau. On dit qu’elle donne de la force à ceux qui ne renoncent jamais.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Ne jamais renoncer',
        'Capture 8 Pokémon Combat à Sinnoh.',
        catchOf(8, 'fighting'),
        'Les Pokémon que tu croises au bord du lac Courage ne fuient plus : ils te regardent droit dans les yeux, comme pour te mettre au défi.',
      ),
      step(
        'L’éclat de volonté',
        'Trouve l’Éclat de volonté sur la Route 212, lors d’une expédition lancée sous la pluie.',
        find('eclat-de-volonte', 1, 'route-212', 5, { weathers: ['rain'] }),
        'L’éclat s’embrase dès que tu le serres. Au milieu du lac, une ombre bleue s’arrête pour t’observer.',
      ),
      step(
        'Le karatéka du marais',
        'Un karatéka s’entraîne sous la pluie au bord du lac Courage et ne laisse passer que ceux qui le battent : bats Noé (quête).',
        defeated('quete-crefadet-noe'),
        '« Ta volonté est plus forte que mes poings. » Noé s’incline : « L’être du lac aime le feu qui brûle dans les cœurs. Reviens avec des Pokémon Feu. »',
      ),
      step(
        'Le feu du courage',
        'Réussis une expédition sur la Route 212 avec 2 Pokémon Feu de PE 800 ou plus.',
        expedition('route-212', { memberType: 'fire', memberCount: 2, minMemberPower: 800 }),
        'La pluie s’arrête net. Créfadet surgit du lac en un éclair bleu et se met en garde : il veut voir ta volonté de ses propres yeux.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(482, 50, 'guardian')] },
  },
  {
    id: 'cresselia',
    kind: 'legendary',
    order: 3,
    name: 'Le cygne lunaire',
    description:
      'À Joliberges, le fils d’un marin ne se réveille plus : il est prisonnier d’un cauchemar. Seule une plume venue de l’île Pleine-Lune pourrait le sauver.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'La traversée de nuit',
        'Réussis une expédition sur les Routes 218 à 220, lancée de nuit, avec 2 Pokémon Psy.',
        expedition('routes-218-220', { memberType: 'psychic', memberCount: 2, timeOfDay: 'night' }),
        'Sous la pleine lune, une île apparaît à l’horizon, baignée de lumière argentée. Un cygne lumineux tourne au-dessus de ses arbres.',
      ),
      step(
        'La Plume Lune',
        'Trouve la Plume Lune sur les Routes 218 à 220, lors d’une expédition lancée de nuit.',
        find('plume-lune', 1, 'routes-218-220', 4, { timeOfDay: 'night' }),
        'Posée sur l’oreiller de l’enfant, la plume dissipe son cauchemar. Il ouvre les yeux et murmure : « Une dame en croissant de lune m’a ramené. »',
      ),
      step(
        'La demoiselle de la jetée',
        'Une demoiselle attend le cygne lunaire chaque nuit sur la jetée de Joliberges et ne supporte pas qu’on le lui vole : bats Lison (quête).',
        defeated('quete-cresselia-lison'),
        '« Elle ne vient jamais pour moi… » Lison soupire : « Elle aime les Pokémon qui font de beaux rêves. Montre-lui une équipe sereine, au clair de lune. »',
      ),
      step(
        'Au clair de lune',
        'Réussis une expédition sur les Routes 218 à 220, lancée de nuit, avec 3 Pokémon de PE 800 ou plus.',
        expedition('routes-218-220', { memberCount: 3, minMemberPower: 800, timeOfDay: 'night' }),
        'Cresselia descend des nuages et frôle ton équipe d’une aile. Puis elle repart, laissant une traînée d’argent : elle parcourt désormais Sinnoh.',
      ),
    ],
    rewards: { ...ROAMER_REWARD, pokemon: [roamer(488, 50)] },
  },
  {
    id: 'heatran',
    kind: 'legendary',
    order: 4,
    name: 'Le dôme de lave',
    description:
      'Le Mont Abrupt gronde de plus en plus fort. Un chercheur pense qu’un Pokémon vit au cœur de la lave, et qu’il protège le volcan.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'La chaleur du nord',
        'Capture 8 Pokémon Feu à Sinnoh.',
        catchOf(8, 'fire'),
        'Tes Pokémon Feu se tournent tous vers le nord, vers un volcan que l’on aperçoit au loin : le Mont Abrupt.',
      ),
      step(
        'La Pierre Magma',
        'Trouve la Pierre Magma sur la Route 214, lors d’une expédition lancée sous un grand soleil.',
        find('pierre-magma', 1, 'route-214', 4, { weathers: ['sun'] }),
        'La pierre palpite comme un cœur brûlant. Elle a été arrachée au volcan : sans elle, le Mont Abrupt s’éteint peu à peu. Son entrée vient de s’ouvrir.',
      ),
      step(
        'Les pentes du volcan',
        'Capture 6 Pokémon Sol au Mont Abrupt.',
        catchOf(6, 'ground', 'mont-abrupt'),
        'Au fond du cratère, une silhouette de métal fondu se déplace sur les parois, à l’envers, comme une araignée.',
      ),
      step(
        'Le montagnard du volcan',
        'Un montagnard a rapporté la Pierre Magma pour sa collection et refuse de la rendre : bats Cornélius (quête) au Mont Abrupt.',
        defeated('quete-heatran-cornelius'),
        '« D’accord, d’accord, je la remets. » Cornélius tend la pierre vers la lave : « Le gardien du volcan n’aime pas l’eau. Méfie-toi de son souffle. »',
      ),
      step(
        'Le cœur du volcan',
        'Réussis une expédition au Mont Abrupt avec 2 Pokémon Eau de PE 900 ou plus.',
        expedition('mont-abrupt', { memberType: 'water', memberCount: 2, minMemberPower: 900 }),
        'La Pierre Magma retrouve sa place et le volcan rugit. Heatran émerge de la lave, ses pattes d’acier rougeoyantes : il ne laissera personne la reprendre.',
      ),
    ],
    rewards: {
      ...BIRD_REWARD,
      pokemon: [legendary(485, 70, 'guardian', { level: 75, hpMultiplier: 6 })],
    },
  },
  {
    id: 'regigigas',
    kind: 'legendary',
    order: 5,
    name: 'Le colosse originel',
    description:
      'Les fresques de Célestia montrent un colosse qui aurait tiré les continents avec une corde. Les trois colosses de Hoenn seraient ses enfants.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Les trois colosses',
        'Termine les quêtes de Regirock, Registeel et Regice, à Hoenn.',
        completed('regirock', 'registeel', 'regice'),
        'Les trois colosses éveillés, une vieille femme de Célestia te remet un talisman : « Le père de tous les colosses dort sous Frimapic. »',
      ),
      step(
        'Le blizzard de Frimapic',
        'Réussis une expédition sur les Routes 216 et 217, lancée sous la grêle, avec 3 Pokémon de PE 800 ou plus.',
        expedition('routes-216-217', { memberCount: 3, minMemberPower: 800, weathers: ['hail'] }),
        'Le blizzard se lève et dévoile, sous Frimapic, les marches d’un temple gelé. Le talisman se met à vibrer.',
      ),
      step(
        'Les profondeurs gelées',
        'Capture 6 Pokémon Glace au Temple de Frimapic.',
        catchOf(6, 'ice', 'temple-frimapic'),
        'Plus tu descends, plus le froid se fait lourd. Au fond, une immense statue blanche, couverte de mousse, semble attendre.',
      ),
      step(
        'Le ruinémaniac',
        'Un ruinémaniac fouille le temple pour y graver son nom et refuse de partager sa découverte : bats Gédéon (quête).',
        defeated('quete-regigigas-gedeon'),
        '« La statue a bougé, je le jure ! » Gédéon recule : « Elle est lente à s’éveiller… mais rien ne l’arrête quand elle s’est mise en marche. Il faut des poings solides. »',
      ),
      step(
        'Le réveil du colosse',
        'Réussis une expédition au Temple de Frimapic avec 2 Pokémon Combat de PE 1000 ou plus.',
        expedition('temple-frimapic', {
          memberType: 'fighting',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Les sept points de la statue s’allument un à un. Regigigas se lève lentement, puis de plus en plus vite : le colosse originel est réveillé.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(486, 70, 'major', { level: 75 })] },
  },
  {
    id: 'manaphy',
    kind: 'legendary',
    order: 6,
    name: 'Le prince des mers',
    description:
      'Des marins ont repêché un œuf bleu et lumineux au large de Sinnoh, avant de le perdre dans une tempête. Il dériverait encore.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Les courants chauds',
        'Capture 15 Pokémon Eau à Sinnoh.',
        catchOf(15, 'water'),
        'Un marin de Rivamar te montre une carte : les courants chauds poussent tout ce qui flotte vers la Route 223.',
      ),
      step(
        'L’œuf à la dérive',
        'Trouve l’Œuf mystérieux sur la Route 223, avec 2 Pokémon Eau dans l’équipe.',
        find('oeuf-mysterieux', 1, 'route-223', 3, { memberType: 'water', memberCount: 2 }),
        'L’œuf est tiède et bat doucement. Il ne réagit qu’à l’eau de mer : il veut rejoindre le large.',
      ),
      step(
        'La nageuse du large',
        'Une nageuse a suivi l’œuf depuis des semaines et veut le couver elle-même : bats Ludmila (quête) sur la Route 223.',
        defeated('quete-manaphy-ludmila'),
        '« Il t’a choisi, pas moi. » Ludmila sourit : « Il éclora entouré de Pokémon de la mer. Emmène-le loin, avec ceux qui nagent le mieux. »',
      ),
      step(
        'L’éclosion',
        'Réussis une expédition sur les Routes 218 à 220 avec 3 Pokémon Eau de PE 900 ou plus.',
        expedition('routes-218-220', { memberType: 'water', memberCount: 3, minMemberPower: 900 }),
        'L’œuf se fend au milieu des vagues. Manaphy en sort, regarde ton équipe… et la défie aussitôt, d’humeur joueuse.',
      ),
    ],
    rewards: {
      ...MYTHICAL_REWARD,
      pokemon: [legendary(490, 50, 'mythical', { hpMultiplier: 4.5, statMultiplier: 1.15 })],
    },
  },
  {
    id: 'phione',
    kind: 'legendary',
    order: 7,
    name: 'Les enfants de la mer',
    description:
      'Depuis que Manaphy a éclos, de petits Pokémon bleus suivent les bateaux au large de Sinnoh. Ils chercheraient leur prince.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('manaphy'),
    steps: [
      step(
        'Le prince revient',
        'Réussis une expédition sur la Route 223 avec Manaphy dans l’équipe.',
        expedition('route-223', { speciesIds: [490] }),
        'Manaphy chante au-dessus des vagues. Au loin, de petites têtes bleues sortent de l’eau pour lui répondre.',
      ),
      step(
        'Les Écailles Cœur',
        'Trouve 3 Écailles Cœur sur les Routes 218 à 220, lors d’expéditions lancées sous la pluie.',
        find('ecaille-coeur', 3, 'routes-218-220', 4, { weathers: ['rain'] }),
        'Les écailles forment une piste qui mène vers le large, là où les petits Pokémon bleus se rassemblent.',
      ),
      step(
        'Le pêcheur obstiné',
        'Un pêcheur veut attraper l’un de ces petits Pokémon bleus pour le vendre : bats Gildas (quête) sur les Routes 218 à 220.',
        defeated('quete-phione-gildas'),
        '« Bon, bon, je range mes filets. » Gildas hausse les épaules : « Ils ne font confiance qu’au prince. Ramène-le-leur avec une équipe solide. »',
      ),
      step(
        'Le banc des Phione',
        'Réussis une expédition sur la Route 223 avec Manaphy et 2 Pokémon Eau de PE 800 ou plus.',
        expedition('route-223', {
          speciesIds: [490],
          memberType: 'water',
          memberCount: 2,
          minMemberPower: 800,
        }),
        'Un Phione se détache du banc et nage jusqu’à Manaphy. Puis il se tourne vers toi, bien décidé à voir si tu mérites son prince.',
      ),
    ],
    rewards: { ...BIRD_REWARD, pokemon: [legendary(489, 50, 'mythical')] },
  },
  {
    id: 'dialga',
    kind: 'legendary',
    order: 8,
    name: 'Le maître du temps',
    description:
      'La Team Galaxie a capturé l’énergie des trois lacs pour forger une chaîne. Au sommet du Mont Couronné, elle veut s’emparer du temps.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: lakes,
    steps: [
      step(
        'L’acier du temps',
        'Capture 8 Pokémon Acier à Sinnoh.',
        catchOf(8, 'steel'),
        'Les horloges de Voilaroc se sont toutes arrêtées à la même minute. Des sbires de la Team Galaxie ont été vus au Mont Couronné.',
      ),
      step(
        'La Chaîne Rouge',
        'Trouve la Chaîne Rouge au Mont Couronné, avec Créhelf et Créfadet dans l’équipe.',
        find('chaine-rouge', 1, 'mont-couronne', 4, { speciesIds: [480, 482] }),
        'Créhelf et Créfadet arrachent la Chaîne Rouge aux sbires. Elle pulse au rythme d’un cœur géant ; au sommet du mont, l’accès aux Colonnes Lances s’est ouvert.',
      ),
      step(
        'Le sommet du mont',
        'Capture 5 Pokémon aux Colonnes Lances.',
        catchOf(5, null, 'colonnes-lances'),
        'Entre les piliers brisés, le temps hésite : tes pas résonnent avant que tu ne les fasses.',
      ),
      step(
        'Le scientifique de la Team Galaxie',
        'Un scientifique de la Team Galaxie tente d’utiliser une copie de la Chaîne Rouge : bats Sirius (quête) aux Colonnes Lances.',
        defeated('quete-dialga-sirius'),
        '« Sans la vraie chaîne, rien ne répond… » Sirius recule : « Le maître du temps est fait d’acier et de dragon. Seule la force de la terre l’ébranlera. »',
      ),
      step(
        'L’arrêt du temps',
        'Réussis une expédition aux Colonnes Lances avec 2 Pokémon Sol de PE 1000 ou plus.',
        expedition('colonnes-lances', {
          memberType: 'ground',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'Le ciel se fige. Dialga apparaît entre les colonnes dans un rugissement qui arrête le vent lui-même : le temps t’appartient… s’il le veut bien.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(483, 70, 'major')] },
  },
  {
    id: 'palkia',
    kind: 'legendary',
    order: 9,
    name: 'Le maître de l’espace',
    description:
      'Dialga calmé, l’espace lui-même se déchire au-dessus des Colonnes Lances. Son maître ne tolère pas qu’on ait dérangé son rival.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('dialga'),
    steps: [
      step(
        'Les marées folles',
        'Capture 10 Pokémon Eau à Sinnoh.',
        catchOf(10, 'water'),
        'Les marées ne suivent plus la lune : à Rivamar, la mer recule et revient sans prévenir. L’espace se tord quelque part.',
      ),
      step(
        'La Perle d’espace',
        'Trouve la Perle d’espace sur la Route 223, lors d’une expédition lancée sous la pluie.',
        find('perle-d-espace', 1, 'route-223', 4, { weathers: ['rain'] }),
        'Dans la perle, un ciel entier tourne lentement. Elle tire ta main vers le Mont Couronné, comme aimantée.',
      ),
      step(
        'Retour au sommet',
        'Réussis une expédition aux Colonnes Lances avec 2 Pokémon Eau.',
        expedition('colonnes-lances', { memberType: 'water', memberCount: 2 }),
        'Les colonnes semblent plus éloignées les unes des autres qu’hier. L’espace s’étire, et une sbire de la Team Galaxie t’attend.',
      ),
      step(
        'La sbire de la Team Galaxie',
        'Une sbire de la Team Galaxie veut prendre le contrôle de l’espace avec la Perle : bats Véga (quête) aux Colonnes Lances.',
        defeated('quete-palkia-vega'),
        '« L’espace devait nous appartenir… » Véga laisse tomber sa copie de la perle : « Le maître de l’espace est de la lignée des dragons. Seul un dragon peut lui tenir tête. »',
      ),
      step(
        'La déchirure',
        'Réussis une expédition aux Colonnes Lances avec 2 Pokémon Dragon de PE 1000 ou plus.',
        expedition('colonnes-lances', {
          memberType: 'dragon',
          memberCount: 2,
          minMemberPower: 1000,
        }),
        'L’espace se déchire comme un rideau. Palkia s’avance par la brèche, ses perles brillant aux épaules : il veut mesurer ta force.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(484, 70, 'major', { level: 75 })] },
  },
  {
    id: 'giratina',
    kind: 'legendary',
    order: 10,
    name: 'Le banni du monde',
    description:
      'Dialga et Palkia apaisés, une ombre immense rôde sous le Mont Couronné. Celui que l’on a banni dans un monde à l’envers réclame sa place.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('dialga', 'palkia'),
    steps: [
      step(
        'Les ombres inversées',
        'Réussis une expédition au Mont Couronné, lancée de nuit, avec 2 Pokémon Spectre.',
        expedition('mont-couronne', { memberType: 'ghost', memberCount: 2, timeOfDay: 'night' }),
        'Tes Pokémon Spectre projettent des ombres qui ne suivent plus leur corps. Elles pointent toutes vers le Vieux Château.',
      ),
      step(
        'L’éclat de distorsion',
        'Trouve l’Éclat de distorsion au Vieux Château, lors d’une expédition lancée de nuit.',
        find('eclat-de-distorsion', 1, 'vieux-chateau', 4, { timeOfDay: 'night' }),
        'L’éclat ouvre une faille dans le miroir de la grande salle : derrière, un monde où les cascades coulent vers le ciel. Le Monde Distorsion t’est ouvert.',
      ),
      step(
        'Le monde à l’envers',
        'Capture 6 Pokémon Spectre dans le Monde Distorsion.',
        catchOf(6, 'ghost', 'monde-distorsion'),
        'Ici, le haut et le bas n’existent plus. Une ombre gigantesque passe sous tes pieds, puis au-dessus de ta tête.',
      ),
      step(
        'Le kinésiste égaré',
        'Un kinésiste est entré dans le Monde Distorsion il y a des mois et ne veut plus en sortir : bats Orphée (quête).',
        defeated('quete-giratina-orphee'),
        '« Ici, personne ne me juge… » Orphée te regarde enfin : « Le banni est fait d’ombre et de dragon. Les Pokémon des ténèbres ne le craignent pas. Viens la nuit. »',
      ),
      step(
        'Le banni',
        'Réussis une expédition dans le Monde Distorsion, lancée de nuit, avec 2 Pokémon Ténèbres de PE 1000 ou plus.',
        expedition('monde-distorsion', {
          memberType: 'dark',
          memberCount: 2,
          minMemberPower: 1000,
          timeOfDay: 'night',
        }),
        'Les ombres se rassemblent en une seule. Giratina déploie ses ailes déchirées et pousse un cri qui fait trembler les deux mondes.',
      ),
    ],
    rewards: { ...MAJOR_REWARD, pokemon: [legendary(487, 70, 'major', { level: 75 })] },
  },
  {
    id: 'darkrai',
    kind: 'legendary',
    order: 11,
    name: 'Le cauchemar',
    description:
      'Cresselia a chassé les cauchemars de Joliberges, mais pas leur source. Sur une île sans lune, quelque chose fait encore de mauvais rêves.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('cresselia'),
    steps: [
      step(
        'Les rêves noirs',
        'Capture 10 Pokémon Ténèbres à Sinnoh.',
        catchOf(10, 'dark'),
        'À l’hôtel de Joliberges, une chambre reste fermée : ceux qui y dorment rêvent d’une île noire, toujours la même.',
      ),
      step(
        'La Carte Membre',
        'Trouve la Carte Membre au Vieux Château, avec 2 Pokémon Ténèbres dans l’équipe.',
        find('carte-membre', 1, 'vieux-chateau', 4, { memberType: 'dark', memberCount: 2 }),
        'La carte ouvre la chambre fermée. Tu t’y endors… et te réveilles sur une plage sans lune : l’Île Nouvellune.',
      ),
      step(
        'La forêt sans lune',
        'Capture 5 Pokémon Ténèbres sur l’Île Nouvellune.',
        catchOf(5, 'dark', 'ile-nouvellune'),
        'Les arbres chuchotent, les ombres bougent. Tes Pokémon ont du mal à garder les yeux ouverts.',
      ),
      step(
        'Le sage endormi',
        'Un sage dort debout au cœur de la forêt, prisonnier d’un rêve, et attaque quiconque l’approche : bats Anselme (quête).',
        defeated('quete-darkrai-anselme'),
        'Anselme se réveille en sursaut : « Merci… Le maître des cauchemars ne fait pas exprès. Seuls des poings francs l’empêcheront de t’endormir. »',
      ),
      step(
        'Le maître des cauchemars',
        'Réussis une expédition sur l’Île Nouvellune, lancée de nuit, avec 2 Pokémon Combat de PE 1000 ou plus.',
        expedition('ile-nouvellune', {
          memberType: 'fighting',
          memberCount: 2,
          minMemberPower: 1000,
          timeOfDay: 'night',
        }),
        'Une ombre se détache des arbres, un œil bleu brille sous sa crinière blanche. Darkrai tend la main : le cauchemar commence.',
      ),
    ],
    rewards: {
      ...MYTHICAL_REWARD,
      pokemon: [legendary(491, 50, 'mythical', { hpMultiplier: 4.5, statMultiplier: 1.15 })],
    },
  },
  {
    id: 'shaymin',
    kind: 'legendary',
    order: 12,
    name: 'Le hérisson des fleurs',
    description:
      'Un vieux professeur de Kanto a écrit à Sinnoh : au bout de la Route 224, un champ de fleurs cacherait un Pokémon qui fait fleurir les terres arides.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Un Pokédex bien rempli',
        'Capture 80 % du Pokédex de Sinnoh.',
        { type: 'regionDexPercent', regionId: 'sinnoh', percent: 80 },
        'Ton Pokédex impressionne jusqu’à Kanto : on te fait savoir qu’une lettre t’attend, perdue quelque part à Floraville.',
      ),
      step(
        'La lettre du professeur',
        'Trouve la Lettre du Prof. Chen au Pré de Floraville, lors d’une expédition lancée de jour.',
        find('lettre-du-prof', 1, 'pre-floraville', 4, { timeOfDay: 'day' }),
        'La lettre décrit le chemin d’un champ de fleurs face à la mer, au bout de la Route 224. Fleur Paradis t’est ouverte.',
      ),
      step(
        'Le champ de fleurs',
        'Capture 6 Pokémon Plante à Fleur Paradis.',
        catchOf(6, 'grass', 'fleur-paradis'),
        'Partout où tu passes, de petites touffes d’herbe se mettent à fleurir. Quelque chose te suit en se cachant.',
      ),
      step(
        'L’aromadame',
        'Une aromadame cultive Fleur Paradis depuis des années et la défend contre les intrus : bats Bertille (quête).',
        defeated('quete-shaymin-bertille'),
        '« Tu respectes les fleurs, je le vois. » Bertille sourit : « Le petit hérisson n’aime que le soleil. Viens par beau temps, avec des Pokémon qui brûlent les mauvaises herbes. »',
      ),
      step(
        'Le hérisson des fleurs',
        'Réussis une expédition à Fleur Paradis, lancée sous un grand soleil, avec 2 Pokémon Feu de PE 900 ou plus.',
        expedition('fleur-paradis', {
          memberType: 'fire',
          memberCount: 2,
          minMemberPower: 900,
          weathers: ['sun'],
        }),
        'Un buisson de fleurs se met à courir : Shaymin pointe le museau, renifle tes Pokémon… et décide de jouer avec eux, à sa façon.',
      ),
    ],
    rewards: {
      ...MYTHICAL_REWARD,
      pokemon: [legendary(492, 50, 'mythical', { hpMultiplier: 4.5, statMultiplier: 1.15 })],
    },
  },
  {
    id: 'arceus',
    kind: 'legendary',
    order: 13,
    name: 'Le Pokémon Alpha',
    description:
      'Le temps, l’espace et l’antimatière sont apaisés. Selon les mythes de Célestia, leur créateur attendrait, au-delà des Colonnes Lances, celui qui les a réunis.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('dialga', 'palkia', 'giratina'),
    steps: [
      step(
        'Le monde tout entier',
        'Capture 95 % du Pokédex de Sinnoh.',
        { type: 'regionDexPercent', regionId: 'sinnoh', percent: 95 },
        'Une mythologue de Célestia te reçoit : « Celui qui connaît tous les Pokémon de Sinnoh peut entendre la flûte du commencement. »',
      ),
      step(
        'Les fragments de plaque',
        'Trouve 3 Fragments de plaque au Front de Combat.',
        find('fragment-de-plaque', 3, 'front-de-combat', 4),
        'Réunis, les fragments dessinent un Pokémon aux seize couleurs, dressé au-dessus d’un escalier de lumière.',
      ),
      step(
        'La Flûte Azur',
        'Trouve la Flûte Azur aux Colonnes Lances, lors d’une expédition lancée de nuit.',
        find('flute-azur', 1, 'colonnes-lances', 3, { timeOfDay: 'night' }),
        'Le son de la flûte est si pur que les étoiles semblent se rapprocher. Un escalier de lumière se dessine au-dessus des colonnes.',
      ),
      step(
        'Le gardien des mythes',
        'Le petit-fils de la mythologue garde l’escalier de lumière et veut s’assurer que tu en es digne : bats Ulysse (quête).',
        defeated('quete-arceus-ulysse'),
        '« Grand-mère avait raison sur toi. » Ulysse s’écarte : « Au sommet, il n’y a pas de faiblesse à viser. Seule une équipe forte tout entière tiendra. »',
      ),
      step(
        'La Salle de l’Origine',
        'Réussis une expédition aux Colonnes Lances, lancée de nuit, avec 4 Pokémon de PE 1100 ou plus.',
        expedition('colonnes-lances', { memberCount: 4, minMemberPower: 1100, timeOfDay: 'night' }),
        'L’escalier te mène au-delà des nuages. Arceus t’attend, immobile, ses plaques flottant autour de lui. Il te juge en silence… puis attaque.',
      ),
    ],
    rewards: {
      ...reward({
        currency: 100_000,
        items: [
          { itemId: 'gold-bottle-cap', quantity: 1 },
          { itemId: 'ability-patch', quantity: 1 },
        ],
      }),
      pokemon: [legendary(493, 80, 'apex', { level: 78, hpMultiplier: 6 })],
    },
  },
];

// --- Quêtes de formes ---------------------------------------------------------------------------

/** Récompense d'une quête de forme : son ou ses objets de forme, et de l'argent. */
const formReward = (...itemIds: string[]) => ({
  ...reward({ currency: 50_000, items: itemIds.map((itemId) => ({ itemId, quantity: 1 })) }),
  pokemon: [],
});

/** Quêtes de formes de Sinnoh (après les quêtes légendaires de la région). */
export const sinnohFormQuests: Quest[] = [
  {
    id: 'dialga-originel',
    kind: 'form',
    order: 14,
    name: 'Le Globe Adamant',
    description:
      'Mars, commandante de la Team Galaxie, a trouvé un globe qui rendrait à Dialga sa forme des origines. Elle compte s’en servir.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('dialga'),
    steps: [
      step(
        'Le battement du temps',
        'Réussis une expédition aux Colonnes Lances avec Dialga dans l’équipe.',
        expedition('colonnes-lances', { speciesIds: [483] }),
        'Dialga s’arrête devant une fresque où il apparaît plus massif, cuirassé comme une forteresse : sa Forme Originelle.',
      ),
      step(
        'Les grains de temps',
        'Trouve 3 Grains de temps au Mont Couronné, lors d’expéditions lancées de jour.',
        find('grain-de-temps', 3, 'mont-couronne', 4, { timeOfDay: 'day' }),
        'Les grains brillent comme un éclat adamantin. Ils proviennent d’un globe que la Team Galaxie a extrait du mont.',
      ),
      step(
        'La piste de Mars',
        'Capture 10 Pokémon Acier à Sinnoh.',
        catchOf(10, 'steel'),
        'Un ouvrier de l’Île de Fer a vu une femme aux cheveux rouges embarquer avec une caisse lumineuse, en direction du Mont Couronné.',
      ),
      step(
        'L’entrepôt de l’Île de Fer',
        'Réussis 2 expéditions à l’Île de Fer avec 2 Pokémon Combat de PE 1000 ou plus.',
        expedition(
          'ile-de-fer',
          { memberType: 'fighting', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Dans un entrepôt de la Team Galaxie, un carnet : « Mars monte aux Colonnes Lances avec le Globe. Le temps sera à nous. »',
      ),
      step(
        'La commandante Mars',
        'Mars t’attend aux Colonnes Lances, le Globe Adamant à la main : bats-la (quête).',
        defeated('quete-dialga-originel-mars'),
        '« Je voulais seulement un monde où rien ne change… » Mars te tend le Globe Adamant : « Il ne répond qu’à Dialga. Fais-le-lui tenir. »',
      ),
    ],
    rewards: formReward('adamant-crystal'),
  },
  {
    id: 'palkia-originel',
    kind: 'form',
    order: 15,
    name: 'Le Globe Perlé',
    description:
      'Jupiter, commandante de la Team Galaxie, garde un globe nacré qui rendrait à Palkia sa forme des origines.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('palkia'),
    steps: [
      step(
        'L’écho de l’espace',
        'Réussis une expédition aux Colonnes Lances avec Palkia dans l’équipe.',
        expedition('colonnes-lances', { speciesIds: [484] }),
        'Palkia s’arrête devant une fresque où il se dresse sur quatre pattes, une perle immense au poitrail : sa Forme Originelle.',
      ),
      step(
        'Les gouttes d’espace',
        'Trouve 3 Gouttes d’espace sur la Route 223, lors d’expéditions lancées sous la pluie.',
        find('goutte-d-espace', 3, 'route-223', 4, { weathers: ['rain'] }),
        'Chaque goutte flotte au-dessus de ta main sans jamais tomber. Elles viennent d’un globe que Jupiter a emporté.',
      ),
      step(
        'La piste de Jupiter',
        'Capture 10 Pokémon Eau sur la Route 223.',
        catchOf(10, 'water', 'route-223'),
        'Un marin a vu un bateau de la Team Galaxie mettre le cap sur Joliberges, avec une passagère aux cheveux violets.',
      ),
      step(
        'Le port de Joliberges',
        'Réussis 2 expéditions sur les Routes 218 à 220 avec 2 Pokémon Dragon de PE 1000 ou plus.',
        expedition(
          'routes-218-220',
          { memberType: 'dragon', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Le bateau est vide. Sur la table, une carte du Mont Couronné, et un mot : « Rendez-vous aux Colonnes. »',
      ),
      step(
        'La commandante Jupiter',
        'Jupiter veut ouvrir une brèche dans l’espace avec le Globe Perlé : bats-la aux Colonnes Lances (quête).',
        defeated('quete-palkia-originel-jupiter'),
        '« Tu gâches toujours tout… » Jupiter jette le Globe Perlé à tes pieds : « Garde-le. Seul Palkia peut s’en servir de toute façon. »',
      ),
    ],
    rewards: formReward('lustrous-globe'),
  },
  {
    id: 'giratina-originel',
    kind: 'form',
    order: 16,
    name: 'L’Orbe Platiné',
    description:
      'Hélio, l’ancien chef de la Team Galaxie, s’est réfugié dans le Monde Distorsion avec un orbe qui rendrait à Giratina sa forme véritable.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('giratina'),
    steps: [
      step(
        'Le retour dans l’ombre',
        'Réussis une expédition dans le Monde Distorsion avec Giratina dans l’équipe.',
        expedition('monde-distorsion', { speciesIds: [487] }),
        'Dans son monde, Giratina change de silhouette un instant : ses pattes disparaissent, ses ailes deviennent des ombres. Puis tout redevient comme avant.',
      ),
      step(
        'Les ombres figées',
        'Trouve 3 Ombres figées dans le Monde Distorsion, lors d’expéditions lancées de nuit.',
        find('ombre-figee', 3, 'monde-distorsion', 4, { timeOfDay: 'night' }),
        'Les ombres gardent la forme véritable de Giratina. Quelqu’un les a arrachées avec un orbe, et s’est caché plus loin.',
      ),
      step(
        'La piste d’Hélio',
        'Capture 10 Pokémon Spectre à Sinnoh.',
        catchOf(10, 'ghost'),
        'Au Vieux Château, un journal abandonné : « Un monde sans esprit, sans querelle. Je le créerai, même seul. » Il est signé Hélio.',
      ),
      step(
        'Le refuge du chef',
        'Réussis 2 expéditions au Vieux Château avec 2 Pokémon Ténèbres de PE 1000 ou plus.',
        expedition(
          'vieux-chateau',
          { memberType: 'dark', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Derrière le miroir de la grande salle, la faille vers le Monde Distorsion s’est rouverte. Hélio t’attend de l’autre côté.',
      ),
      step(
        'Le chef de la Team Galaxie',
        'Hélio garde l’Orbe Platiné au cœur du Monde Distorsion : bats-le (quête).',
        defeated('quete-giratina-originel-helio'),
        '« Ce monde n’était peut-être pas fait pour moi non plus. » Hélio te tend l’Orbe Platiné : « Giratina, lui, y est chez lui. Rends-lui sa vraie forme. »',
      ),
    ],
    rewards: formReward('griseous-orb'),
  },
  {
    id: 'shaymin-celeste',
    kind: 'form',
    order: 17,
    name: 'La Gracidée',
    description:
      'Saturne, commandant de la Team Galaxie, a cueilli toutes les Gracidées de Floraville. Sans elles, Shaymin ne peut plus prendre son envol.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('shaymin'),
    steps: [
      step(
        'Le vœu de Shaymin',
        'Réussis une expédition à Fleur Paradis avec Shaymin dans l’équipe.',
        expedition('fleur-paradis', { speciesIds: [492] }),
        'Shaymin cherche partout une fleur rose qui ne pousse plus. Une vieille femme de Floraville t’explique : « La Gracidée lui donne des ailes. »',
      ),
      step(
        'Les derniers pétales',
        'Trouve 3 Pétales de Gracidée au Pré de Floraville, lors d’expéditions lancées sous un grand soleil.',
        find('petale-de-gracidee', 3, 'pre-floraville', 4, { weathers: ['sun'] }),
        'Les tiges ont été coupées net, toutes au même endroit. Des empreintes de bottes mènent vers les marais.',
      ),
      step(
        'La piste de Saturne',
        'Capture 10 Pokémon Plante à Sinnoh.',
        catchOf(10, 'grass'),
        'Un employé du Grand Marais a vu un homme aux cheveux bleus repartir avec un bouquet rose, vers Fleur Paradis.',
      ),
      step(
        'Le Grand Marais',
        'Réussis 2 expéditions au Grand Marais avec 2 Pokémon Feu de PE 1000 ou plus.',
        expedition('grand-marais', { memberType: 'fire', memberCount: 2, minMemberPower: 1000 }, 2),
        'Dans une cabane du marais, des pots vides et un mot : « La dernière Gracidée suffira à capturer le hérisson. »',
      ),
      step(
        'Le commandant Saturne',
        'Saturne attend Shaymin à Fleur Paradis, la dernière Gracidée à la main : bats-le (quête).',
        defeated('quete-shaymin-celeste-saturne'),
        '« Ce n’était qu’une fleur… » Saturne te la tend : « Fais-la tenir à Shaymin, et regarde-le s’envoler. »',
      ),
    ],
    rewards: formReward('gracidea'),
  },
  {
    id: 'motisma',
    kind: 'form',
    order: 18,
    name: 'Les appareils de Motisma',
    description:
      'Charon, le scientifique de la Team Galaxie, a mis au point cinq appareils dans lesquels Motisma peut se glisser. Il les cache dans un laboratoire enfoui sous les Éoliennes : terminer la quête ouvre le Laboratoire de Charon des souterrains.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: league,
    steps: [
      step(
        'Le farceur du château',
        'Réussis une expédition au Vieux Château avec Motisma dans l’équipe.',
        expedition('vieux-chateau', { speciesIds: [479] }),
        'Motisma file dans une vieille télévision, puis dans un réfrigérateur rouillé, et en ressort en riant : il adore se glisser dans les appareils.',
      ),
      step(
        'Les pièces détachées',
        'Trouve 5 Pièces détachées aux Éoliennes, lors d’expéditions lancées sous la pluie.',
        find('piece-detachee', 5, 'les-eoliennes', 4, { weathers: ['rain'] }),
        'Chaque pièce porte le sigle de la Team Galaxie et la signature de Charon. Il a construit des appareils sur mesure pour Motisma.',
      ),
      step(
        'L’orage électrique',
        'Capture 10 Pokémon Électrik à Sinnoh.',
        catchOf(10, 'electric'),
        'Les éoliennes tournent sans vent et les lampes clignotent : Charon fait des essais. Son laboratoire est aux Éoliennes.',
      ),
      step(
        'Le laboratoire caché',
        'Réussis 2 expéditions aux Éoliennes avec 2 Pokémon Sol de PE 1000 ou plus.',
        expedition(
          'les-eoliennes',
          { memberType: 'ground', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Tes Pokémon Sol coupent le courant des générateurs. Une porte s’ouvre sous l’éolienne principale : Charon est là.',
      ),
      step(
        'Le scientifique Charon',
        'Charon défend son catalogue d’appareils : bats-le aux Éoliennes (quête).',
        defeated('quete-motisma-charon'),
        '« Mes chefs-d’œuvre ! » Charon soupire et te tend la clé de son laboratoire, enfoui sous les Éoliennes : « Mes cinq appareils y sont restés. Au départ d’une fouille dans les souterrains, choisis mon laboratoire à la place des Profondeurs : Motisma en fera meilleur usage que moi. »',
      ),
    ],
    // Rien d'autre que l'ouverture du Laboratoire de Charon (les cinq appareils s'y trouvent).
    rewards: { ...reward({}), pokemon: [] },
  },
  {
    id: 'plaques-arceus',
    kind: 'form',
    order: 19,
    name: 'Les Plaques d’Arceus',
    description:
      'À la naissance du monde, Arceus aurait semé ses plaques sous Sinnoh. Un vieux montagnard connaît le chemin des strates où elles dorment : terminer la quête ouvre les Strates Originelles des souterrains.',
    image: null,
    regionId: 'sinnoh',
    enabled: true,
    unlock: completed('arceus'),
    steps: [
      step(
        'L’appel des plaques',
        'Réussis une expédition aux Colonnes Lances avec Arceus dans l’équipe.',
        expedition('colonnes-lances', { speciesIds: [493] }),
        'Arceus fixe le sol, immobile. Sous ses sabots, la pierre luit un instant de seize couleurs : ses plaques l’appellent, quelque part sous Sinnoh.',
      ),
      step(
        'Le carnet du montagnard',
        'Trouve 3 Pages de carnet au Mont Couronné.',
        find('page-de-carnet', 3, 'mont-couronne', 4),
        'Les pages décrivent des galeries creusées plus bas que le Cœur de la Terre, et un passage gardé sous les Ruines de Bonville.',
      ),
      step(
        'Les creuseurs',
        'Capture 10 Pokémon Sol à Sinnoh.',
        catchOf(10, 'ground'),
        'Avec autant de Pokémon Sol, aucune roche ne te résistera. Il ne reste qu’à trouver l’auteur du carnet.',
      ),
      step(
        'Le passage des ruines',
        'Réussis 2 expéditions aux Ruines de Bonville avec 2 Pokémon Sol de PE 1000 ou plus.',
        expedition(
          'ruines-bonville',
          { memberType: 'ground', memberCount: 2, minMemberPower: 1000 },
          2,
        ),
        'Sous les ruines, tes Pokémon dégagent un escalier taillé dans le roc. Un montagnard t’y attend, pioche à l’épaule.',
      ),
      step(
        'Le gardien des strates',
        'Basile garde l’accès aux Strates Originelles et veut voir ce que valent tes Pokémon : bats-le (quête).',
        defeated('quete-plaques-basile'),
        '« Tu as la force qu’il faut. » Basile s’écarte et te montre l’escalier qui s’enfonce sous les ruines : « Les plaques d’Arceus dorment là-dessous, dans les Strates Originelles. Au départ d’une fouille dans les souterrains, choisis-les à la place du Cœur de la Terre. »',
      ),
    ],
    // Rien d'autre que l'ouverture des Strates Originelles (les Plaques s'y trouvent).
    rewards: { ...reward({}), pokemon: [] },
  },
];
