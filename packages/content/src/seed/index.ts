import type {
  Collection,
  Region,
  EvolutionMethod,
  EvolutionOverride,
  GameContentData,
  Item,
  ItemInput,
  ProgressReward,
  LootEntry,
  ShopCategory,
  ShopEntry,
  Zone,
} from '../schemas';
import { forms, getSpecies } from '@poke/data';
import type { PokemonForm } from '@poke/data';
import {
  DEFAULT_GUILD_QUEST_TIERS,
  DEFAULT_HELD_ITEM_SETTINGS,
  DEFAULT_ARENA_SETTINGS,
  DEFAULT_CASINO_SETTINGS,
  DEFAULT_MUSEUM_SETTINGS,
  withItemDefaults,
  DEFAULT_LEGENDARY_SETTINGS,
  suggestedSellPrice,
} from '../schemas';
import {
  expansionItems,
  expansionRegions,
  expansionShopEntries,
  expansionTrainers,
  expansionZones,
} from './expansion';
import { combatSettings, dungeonSettings, megaStoneItems, seedDungeons } from './dungeons';
import { formItems, formQuestItems, formQuestTrainers, hoennFormQuests } from './form-quests';
import { heldBonusItems, plateItems, withHeldBonuses } from './held-items';
import { hoennRegion, hoennTrainers, hoennZones } from './hoenn';
import { johtoRegion, johtoTrainers, johtoZones } from './johto';
import { sinnohRegion, sinnohTrainers, sinnohZones } from './sinnoh';
import {
  sinnohFormItems,
  sinnohFormQuestTrainers,
  sinnohFormQuests,
  sinnohQuestItems,
  sinnohQuestTrainers,
  sinnohQuests,
} from './sinnoh-quests';
import { kalosRegion, kalosTrainers, kalosZones } from './kalos';
import {
  kalosFormItems,
  kalosFormQuestTrainers,
  kalosFormQuests,
  kalosQuestItems,
  kalosQuestTrainers,
  kalosQuests,
} from './kalos-quests';
import { unysRegion, unysTrainers, unysZones } from './unys';
import {
  unysFormItems,
  unysFormQuestTrainers,
  unysFormQuests,
  unysQuestItems,
  unysQuestTrainers,
  unysQuests,
} from './unys-quests';
import { kantoTrainers, kantoZones } from './kanto';
import {
  QUEST_ZONE_STEPS,
  hoennQuests,
  johtoQuests,
  kantoQuests,
  questItems,
  questTrainers,
} from './quests';
import { loot, withOwnLootTables } from './loot';
import { artifactItems } from './artifacts';
import { oddKeystone, undergroundLootTables, undergroundSettings } from './underground';
import { withSpecialEncounters } from './special-encounters';
import { chestEntries, guildChestItems, guildQuests } from './guilds';

/**
 * Contenu de test (`@poke/content/seed`), écrit en TypeScript.
 *
 * Il sert aux tests automatiques, et à remplir une base neuve quand l'instantané
 * `content/game-content.json` est absent. Ce n'est **pas** la source de vérité : le contenu réel
 * vit en base, se règle dans l'admin et s'en écarte librement. Modifier ces fichiers ne change
 * donc rien pour les joueurs ; pour cela, voir « Migration de contenu » dans docs/RECETTES.md.
 *
 * Un fichier par région (`kanto`, `johto`, `hoenn`, `sinnoh`, `unys`, `kalos`, puis `expansion`
 * pour les suivantes) et par domaine (`quests`, `sinnoh-quests`, `unys-quests`, `kalos-quests`,
 * `dungeons`, `guilds`, `loot`, `weather`, `special-encounters`) ; celui-ci règle l'équilibrage et les objets, et assemble le tout en `seedContent`. Il n'est pas exporté
 * par `@poke/content`, pour ne pas partir dans le navigateur des joueurs.
 *
 * Valeurs de départ : docs/plans/PLAN.md, section 7.
 */

/** Prix en jetons des lots du casino (un jeton = 1 000 ₽ à l'achat). */
const CASINO_RARE_CANDY_COINS = 10;
const CASINO_MINT_COINS = 50;
/** Lots Pokémon du casino proposés une fois leur région débloquée : lot, espèce, région. */
const CASINO_REGION_PRIZES: [string, number, string][] = [
  ['wobbuffet', 202, 'johto'],
  ['kecleon', 352, 'hoenn'],
  ['rotom', 479, 'sinnoh'],
  ['zorua', 570, 'unys'],
  ['klefki', 707, 'kalos'],
];

/** Aromates proposés dans le contenu de test : nature PokéAPI et nom français. */
const MINTS = [
  ['adamant', 'Rigide'],
  ['modest', 'Modeste'],
  ['jolly', 'Jovial'],
  ['timid', 'Timide'],
  ['bold', 'Assuré'],
  ['calm', 'Calme'],
  ['lonely', 'Solo'],
  ['naughty', 'Mauvais'],
  ['brave', 'Brave'],
  ['impish', 'Malin'],
  ['lax', 'Lâche'],
  ['relaxed', 'Relax'],
  ['mild', 'Doux'],
  ['rash', 'Foufou'],
  ['quiet', 'Discret'],
  ['gentle', 'Gentil'],
  ['careful', 'Prudent'],
  ['sassy', 'Malpoli'],
  ['hasty', 'Pressé'],
  ['naive', 'Naïf'],
  // Aromate Sérieux : nature neutre, comme les quatre autres (Hardi, Docile, Pudique, Bizarre).
  ['serious', 'Sérieux'],
] as const;

const shopCategories: ShopCategory[] = [
  { id: 'balls', name: 'Balls', icon: null, order: 0 },
  { id: 'baies', name: 'Baies', icon: null, order: 1 },
  { id: 'elevage', name: 'Élevage', icon: null, order: 2 },
  { id: 'evolution', name: 'Évolution', icon: null, order: 3 },
  { id: 'rare', name: 'Rare', icon: null, order: 4 },
  { id: 'soin', name: 'Soins', icon: null, order: 5 },
  { id: 'ferme', name: 'Ferme', icon: null, order: 6 },
  // Articles en Points Combat : le jeu les montre dans l'onglet Combat, pas parmi les catégories.
  { id: 'combat', name: 'Combat', icon: null, order: 7 },
];

const article = (
  id: string,
  itemId: string,
  categoryId: string,
  order: number,
  price: number,
  extra: Partial<ShopEntry> = {},
): ShopEntry => ({
  id,
  itemId,
  categoryId,
  order,
  price,
  currency: 'money',
  lotSize: 1,
  unlock: { type: 'always' },
  lockedVisibility: 'locked',
  purchaseLimit: null,
  availableFrom: null,
  availableUntil: null,
  enabled: true,
  gift: null,
  ...extra,
});

/** Une Honor Ball offerte toutes les 10 Poké Balls achetées d'un coup (comme dans les jeux). */
const pokeBallGift = { itemId: 'premier-ball', every: 10, quantity: 1 };

/** Prix : docs/plans/PLAN.md, section 7. Super / Hyper Balls débloquées par les badges Roche et Cascade. */
const shopEntries: ShopEntry[] = [
  article('poke-ball', 'poke-ball', 'balls', 0, 200, { gift: pokeBallGift }),
  article('poke-ball-x10', 'poke-ball', 'balls', 1, 1800, { lotSize: 10, gift: pokeBallGift }),
  article('great-ball', 'great-ball', 'balls', 2, 600, {
    unlock: { type: 'trainerDefeated', trainerId: 'pierre' },
  }),
  article('ultra-ball', 'ultra-ball', 'balls', 3, 1200, {
    unlock: { type: 'trainerDefeated', trainerId: 'ondine' },
  }),
  article('revive', 'revive', 'soin', 0, 2000, {
    unlock: { type: 'badgeCount', count: 4, regionId: 'kanto' },
  }),
  // Parcelle de ferme : débloquée à l'achat, 10 000 ₽ puis × 1,4 à chaque achat ; 17 au plus
  // (ferme de 18 parcelles).
  article('parcelle-ferme', 'parcelle-ferme', 'ferme', 0, 10_000, {
    unlock: { type: 'regionUnlocked', regionId: 'hoenn' },
    lockedVisibility: 'hidden',
    purchaseLimit: { lots: 17, period: 'total' },
  }),
  // Baies : plus vendues, on les trouve en expédition puis on les cultive à la ferme.
  article('razz-berry', 'razz-berry', 'baies', 0, 150, { enabled: false }),
  article('razz-berry-x5', 'razz-berry', 'baies', 1, 600, { lotSize: 5, enabled: false }),
  article('everstone', 'everstone', 'elevage', 0, 10_000, {
    unlock: { type: 'badgeCount', count: 1 },
  }),
  article('destiny-knot', 'destiny-knot', 'elevage', 1, 10_000, {
    unlock: { type: 'eggsHatched', count: 10 },
    lockedVisibility: 'hidden',
    purchaseLimit: { lots: 1, period: 'week' },
  }),
  article('moon-stone', 'moon-stone', 'evolution', 0, 3000, {
    unlock: { type: 'regionDexPercent', regionId: 'kanto', percent: 25 },
  }),
  article('water-stone', 'water-stone', 'evolution', 1, 3000, {
    unlock: { type: 'regionDexPercent', regionId: 'kanto', percent: 25 },
  }),
  article('thunder-stone', 'thunder-stone', 'evolution', 2, 3000, {
    unlock: { type: 'regionDexPercent', regionId: 'kanto', percent: 25 },
  }),
  article('fire-stone', 'fire-stone', 'evolution', 3, 3000, {
    unlock: { type: 'regionDexPercent', regionId: 'kanto', percent: 25 },
  }),
  article('leaf-stone', 'leaf-stone', 'evolution', 4, 3000, {
    unlock: { type: 'regionDexPercent', regionId: 'kanto', percent: 25 },
  }),
  article('linking-cord', 'linking-cord', 'evolution', 5, 5000, {
    unlock: { type: 'badgeCount', count: 2 },
  }),
  // Objets endgame : chers, limités, débloqués par le Conseil 4 et le Maître.
  article('bottle-cap', 'bottle-cap', 'rare', 0, 50_000, {
    unlock: { type: 'trainerDefeated', trainerId: 'olga' },
    purchaseLimit: { lots: 1, period: 'week' },
  }),
  article('gold-bottle-cap', 'gold-bottle-cap', 'rare', 1, 300_000, {
    unlock: { type: 'trainerDefeated', trainerId: 'maitre-blue' },
    purchaseLimit: { lots: 1, period: 'total' },
  }),
  ...MINTS.map(([nature], i) =>
    article(`${nature}-mint`, `${nature}-mint`, 'rare', 2 + i, 20_000, {
      unlock: { type: 'badgeCount', count: 2 },
    }),
  ),
  article('ability-capsule', 'ability-capsule', 'rare', 2 + MINTS.length, 30_000, {
    unlock: { type: 'trainerDefeated', trainerId: 'olga' },
  }),
  article('ability-patch', 'ability-patch', 'rare', 3 + MINTS.length, 150_000, {
    unlock: { type: 'trainerDefeated', trainerId: 'maitre-blue' },
    purchaseLimit: { lots: 1, period: 'week' },
  }),
];

/**
 * Boutique de combat (migrations 0223-0225), en Points Combat gagnés dans les arènes : talents,
 * Capsule d'Argent, Aromates et objets tenus à bonus (pas les Plaques, réservées à Arceus), par
 * prix croissant.
 */
const combatShopEntries: ShopEntry[] = (
  [
    ['ability-patch', 800],
    ['ability-capsule', 200],
    ['bottle-cap', 300],
    ...MINTS.map(([nature]) => [`${nature}-mint`, 150] as const),
    ...[...heldBonusItems, { id: 'metal-coat', rarity: 'epic' }].map(
      // Objets de type (Peau Métal comprise) : 60 PC ; les autres objets tenus : 120 PC (0224).
      (item) => [item.id, item.id === 'metal-coat' || item.rarity === 'rare' ? 60 : 120] as const,
    ),
  ] as [string, number][]
)
  // Prix croissant (0225) ; à prix égal, l'ordre de la liste (tri stable).
  .sort(([, a], [, b]) => a - b)
  .map(([itemId, price], order) =>
    article(`combat-${itemId}`, itemId, 'combat', order, price, { currency: 'battlePoints' }),
  );

const method = (m: Partial<EvolutionMethod>): EvolutionMethod => ({
  minLevel: null,
  itemId: null,
  minHappiness: null,
  timeOfDay: null,
  ...m,
});
const evolution = (from: number, to: number, ...methods: EvolutionMethod[]): EvolutionOverride => ({
  id: `${from}-${to}`,
  fromSpeciesId: from,
  toSpeciesId: to,
  enabled: true,
  methods,
});

/**
 * Évolutions dont la condition PokéAPI n'est pas transposable au jeu idle (attaque connue, genre,
 * pas effectués, Pokémon retourné, nature…) : une condition de niveau ou d'objet équivalente.
 */
const evolutionOverrides: EvolutionOverride[] = [
  evolution(108, 463, method({ minLevel: 33 })), // Excelangue → Coudlangue (Roulade)
  evolution(281, 475, method({ itemId: 'dawn-stone' })), // Kirlia → Gallame (mâle)
  evolution(361, 478, method({ itemId: 'dawn-stone' })), // Stalgamin → Momartik (femelle)
  evolution(114, 465, method({ minLevel: 33 })), // Saquedeneu → Bouldeneu (Pouvoir Antique)
  evolution(190, 424, method({ minLevel: 32 })), // Capumain → Capidextre (Coup Double)
  evolution(193, 469, method({ minLevel: 33 })), // Yanma → Yanmega (Pouvoir Antique)
  evolution(221, 473, method({ minLevel: 34 })), // Cochignon → Mammochon (Pouvoir Antique)
  evolution(133, 700, method({ minHappiness: 220 })), // Évoli → Nymphali (attaque Fée)
  evolution(236, 106, method({ minLevel: 20 })), // Debugant : selon Attaque / Défense
  evolution(236, 107, method({ minLevel: 20 })),
  evolution(236, 237, method({ minLevel: 20 })),
  evolution(290, 292, method({ minLevel: 20 })), // Ningale → Munja (place libre)
  evolution(412, 413, method({ minLevel: 20 })), // Cheniti : selon le genre
  evolution(412, 414, method({ minLevel: 20 })),
  evolution(415, 416, method({ minLevel: 21 })), // Apitrini → Apireine (femelle)
  evolution(438, 185, method({ minLevel: 17 })), // Manzaï → Simularbre (Copie)
  evolution(439, 122, method({ minLevel: 18 })), // Mime Jr. → M. Mime (Copie)
  evolution(458, 226, method({ minLevel: 20 })), // Babimanta → Démanta (Rémoraid)
  evolution(588, 589, method({ itemId: 'linking-cord' })), // Carabing ⇄ Escargaume
  evolution(616, 617, method({ itemId: 'linking-cord' })),
  evolution(674, 675, method({ minLevel: 32 })), // Pandespiègle → Pandarbare (Ténèbres)
  evolution(677, 678, method({ minLevel: 25 })), // Psystigri → Mistigrix
  evolution(686, 687, method({ minLevel: 30 })), // Sepiatop → Sepiatroce (console retournée)
  evolution(705, 706, method({ minLevel: 50 })), // Colimucus → Muplodocus (pluie)
  evolution(757, 758, method({ minLevel: 33 })), // Tritox → Malamandre (femelle)
  evolution(762, 763, method({ minLevel: 29 })), // Candine → Sucreine (Écrasement)
  evolution(803, 804, method({ minLevel: 40 })), // Vémini → Mandrillon (Draco-Choc)
  evolution(808, 809, method({ minLevel: 50 })), // Meltan → Melmetal (Bonbons Meltan)
  evolution(848, 849, method({ minLevel: 30 })), // Toxizap → Salarsen (nature)
  evolution(852, 853, method({ minLevel: 35 })), // Poulpaf → Krakos (Provoc)
  evolution(868, 869, method({ itemId: 'strawberry-sweet' })), // Crèmy → Charmilly (pirouette)
  evolution(915, 916, method({ minLevel: 18 })), // Gourmelet → Fragroin
  evolution(922, 923, method({ minLevel: 35 })), // Pohmotte → Pohmarmotte (1 000 pas)
  evolution(946, 947, method({ minLevel: 30 })), // Virovent → Virevorreur (1 000 pas)
  evolution(953, 954, method({ minLevel: 30 })), // Léboulérou → Bérasca (1 000 pas)
  evolution(963, 964, method({ minLevel: 38 })), // Dofin → Superdofin (multijoueur)
  evolution(57, 979, method({ minLevel: 45 })), // Colossinge → Courrousinge (Poing de Colère)
  evolution(203, 981, method({ minLevel: 32 })), // Girafarig → Farigiraf (Double Laser)
  evolution(206, 982, method({ minLevel: 32 })), // Insolourdo → Deusolourdo (Vrille Infernale)
  evolution(217, 901, method({ itemId: 'peat-block', timeOfDay: 'night' })), // Ursaring → Ursaking
  evolution(234, 899, method({ minLevel: 31 })), // Cerfrousse → Cerbyllin (Sprint Bouclier)
  evolution(625, 983, method({ minLevel: 52 })), // Scalproie → Scalpereur (3 Scalproie vaincus)
  evolution(999, 1000, method({ minLevel: 40 })), // Mordudor → Gromago (999 pièces)
  evolution(1011, 1019, method({ minLevel: 40 })), // Pomdramour → Pomdorochi (Cri Draconique)
];

const reward = (r: Partial<ProgressReward>): ProgressReward => ({
  currency: 0,
  items: [],
  expeditionSlots: 0,
  daycareSlots: 0,
  incubators: 0,
  bonuses: [],
  ...r,
});

/** Région de chaque génération (collections dont l'espèce n'est dans aucun Pokédex régional). */
const GENERATION_REGIONS = [
  'kanto',
  'johto',
  'hoenn',
  'sinnoh',
  'unys',
  'kalos',
  'alola',
  'galar',
  'paldea',
];

/** « A », « A et B », « A, B et C ». */
const frenchList = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`;

const slugify = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** « de Kanto », « d’Unys ». */
const ofName = (name: string) => `${/^[aeiouyéèê]/i.test(name) ? 'd’' : 'de '}${name}`;

/** Bonus permanent d'une collection selon son nombre de cases : 1 % (≤ 4), 2 % (≤ 15), 3 %. */
const collectionBonus = (total: number) => (total <= 4 ? 1 : total <= 15 ? 2 : 3);

/**
 * Région d'une collection : la première (dans l'ordre) dont le Pokédex contient l'espèce, sinon
 * celle de sa génération. `sorted` : les régions triées par ordre.
 */
function speciesRegion(sorted: Region[], speciesId: number): Region {
  return (
    sorted.find((r) => r.speciesIds.includes(speciesId)) ??
    sorted.find((r) => r.id === GENERATION_REGIONS[getSpecies(speciesId)!.generation - 1])!
  );
}

/** Formes d'un type, par espèce, dans l'ordre des numéros. */
function formsBySpecies(kind: PokemonForm['kind']): Map<number, PokemonForm[]> {
  const bySpecies = new Map<number, PokemonForm[]>();
  for (const form of forms.filter((f) => f.kind === kind).sort((a, b) => a.speciesId - b.speciesId))
    bySpecies.set(form.speciesId, [...(bySpecies.get(form.speciesId) ?? []), form]);
  return bySpecies;
}

/**
 * Place des collections dans l'onglet de leur région (demande du 17 déc.) : ordre = 100 × ordre de
 * la région + décalage de la catégorie + rang dans la catégorie. Formes des Pokémon ordinaires,
 * puis formes de combat, formes des légendaires et fabuleux, Primo-Résurgences, Méga-Évolutions,
 * formes Gigamax (moins de 20 collections par catégorie et par région).
 */
const COLLECTION_ORDER = {
  natural: 0,
  battle: 20,
  legendary: 40,
  primal: 50,
  mega: 60,
  gmax: 70,
} as const;

/** Collection de formes avant numérotation (ordre, bonus). */
interface FormGroup {
  id: string;
  name: string;
  description: string;
  speciesIds: number[];
  formIds: number[];
  category: keyof typeof COLLECTION_ORDER;
}

/** Méga-Évolutions ou formes Gigamax d'une région, sans leurs Pokémon de base. */
function regionFormGroup(
  sorted: Region[],
  region: Region,
  kind: 'mega' | 'gmax',
): FormGroup | null {
  const list = [...formsBySpecies(kind)].filter(([id]) => speciesRegion(sorted, id) === region);
  if (list.length === 0) return null;
  const formIds = list.flatMap(([, f]) => f.map((form) => form.id));
  const many = formIds.length > 1;
  const noun =
    kind === 'mega' ? `Méga-Évolution${many ? 's' : ''}` : `forme${many ? 's' : ''} Gigamax`;
  return {
    id: `${kind === 'mega' ? 'mega' : 'gigamax'}-${region.id}`,
    name: `${kind === 'mega' ? 'Méga-Évolutions' : 'Formes Gigamax'} ${ofName(region.name)}`,
    description: `${many ? formIds.length : 'Une'} ${noun} à obtenir.`,
    speciesIds: [],
    formIds,
    category: kind,
  };
}

/** Primo-Résurgence ou formes de combat d'une espèce, avec sa forme par défaut. */
function speciesFormGroup(speciesId: number, list: PokemonForm[]): FormGroup {
  const name = getSpecies(speciesId)!.nameFr;
  const primal = list[0]!.kind === 'primal';
  const many = list.length > 1;
  const noun = primal ? 'Primo-Résurgence' : `forme${many ? 's' : ''} de combat`;
  return {
    id: `${primal ? 'primo' : 'combat'}-${slugify(name)}`,
    name: `${primal ? 'Primo-Résurgence' : `Forme${many ? 's' : ''} de combat`} ${ofName(name)}`,
    description: `${list.length > 1 ? list.length : 'Une'} ${noun} à obtenir, forme par défaut comprise.`,
    speciesIds: [speciesId],
    formIds: list.map((f) => f.id),
    category: primal ? 'primal' : 'battle',
  };
}

/**
 * Collections des formes qui n'ont pas leur case au Pokédex : Méga-Évolutions et formes Gigamax,
 * une collection par région (formes seules) ; Primo-Résurgences et formes de combat, une
 * par espèce (forme par défaut comprise), comme Deoxys parmi les formes naturelles. Régions et
 * bonus comme `naturalFormCollections` ; ordre : voir `COLLECTION_ORDER`.
 */
function specialFormCollections(regions: Region[]): Collection[] {
  const sorted = [...regions].sort((a, b) => a.order - b.order);
  const perSpecies = [...formsBySpecies('primal'), ...formsBySpecies('battle')];
  return sorted.flatMap((region) => {
    const groups = [
      regionFormGroup(sorted, region, 'mega'),
      regionFormGroup(sorted, region, 'gmax'),
      ...perSpecies
        .filter(([id]) => speciesRegion(sorted, id) === region)
        .map(([id, list]) => speciesFormGroup(id, list)),
    ].filter((g) => g !== null);
    const rank = new Map<string, number>();
    return groups.map(({ category, ...g }, i): Collection => {
      const total = g.speciesIds.length + g.formIds.length;
      const index = rank.get(category) ?? 0;
      rank.set(category, index + 1);
      return {
        ...g,
        order: region.order * 100 + COLLECTION_ORDER[category] + index,
        rewards: reward({
          bonuses: [
            {
              type: (['capture', 'money', 'xp'] as const)[i % 3]!,
              percent: collectionBonus(total),
            },
          ],
        }),
        regionId: region.id,
      };
    });
  });
}

/** Espèces hors des collections de formes : Paragruel n'évolue pas de Bargantua dans le jeu (0227). */
const NOT_IN_FORM_COLLECTIONS: ReadonlySet<number> = new Set([902]);

/**
 * Collections des formes naturelles (variantes d'apparence et variétés : Zarbi, Prismillon,
 * Motisma…) : une par lignée, avec ses espèces (forme par défaut) et toutes leurs formes, même
 * celles qu'on ne peut pas encore obtenir. Région : la première dont le Pokédex contient l'espèce
 * de base, sinon celle de sa génération ; ordre : voir `COLLECTION_ORDER` (lignée légendaire ou
 * fabuleuse à part). Uniquement de petits bonus permanents, de 1 à 3 % selon la taille.
 */
function naturalFormCollections(regions: Region[]): Collection[] {
  const sorted = [...regions].sort((a, b) => a.order - b.order);
  const lines = new Map<number, PokemonForm[]>();
  for (const form of forms) {
    if (form.kind !== 'cosmetic' && form.kind !== 'alternate') continue;
    if (NOT_IN_FORM_COLLECTIONS.has(form.speciesId)) continue;
    const chain = getSpecies(form.speciesId)!.evolutionChainId;
    lines.set(chain, [...(lines.get(chain) ?? []), form]);
  }
  const groups = [...lines.values()]
    .map((lineForms) => {
      const speciesIds = [...new Set(lineForms.map((f) => f.speciesId))].sort((a, b) => a - b);
      const region = speciesRegion(sorted, speciesIds[0]!);
      return { speciesIds, formIds: lineForms.map((f) => f.id), region };
    })
    .sort((a, b) => a.region.order - b.region.order || a.speciesIds[0]! - b.speciesIds[0]!);

  const rank = new Map<string, number>();
  return groups.map(({ speciesIds, formIds, region }, i): Collection => {
    const names = speciesIds.map((id) => getSpecies(id)!.nameFr);
    const total = speciesIds.length + formIds.length;
    const legendary = speciesIds.some((id) => {
      const species = getSpecies(id)!;
      return species.isLegendary || species.isMythical;
    });
    const category = legendary ? 'legendary' : 'natural';
    const rankKey = `${region.id}:${category}`;
    const index = rank.get(rankKey) ?? 0;
    rank.set(rankKey, index + 1);
    const type = (['capture', 'money', 'xp'] as const)[i % 3]!;
    return {
      id: `formes-${slugify(names[0]!)}`,
      order: region.order * 100 + COLLECTION_ORDER[category] + index,
      name: `Formes ${ofName(frenchList(names))}`,
      description: `${total} formes à capturer, ${
        names.length > 1 ? 'formes par défaut comprises' : 'forme par défaut comprise'
      }.`,
      speciesIds,
      rewards: reward({ bonuses: [{ type, percent: collectionBonus(total) }] }),
      regionId: region.id,
      formIds,
    };
  });
}

const regions: Region[] = [
  {
    id: 'kanto',
    order: 0,
    name: 'Kanto',
    image: null,
    speciesIds: Array.from({ length: 151 }, (_, i) => i + 1),
    starterSpeciesIds: [1, 4, 7],
    enabled: true,
    unlock: { type: 'always' },
  },
  johtoRegion,
  hoennRegion,
  sinnohRegion,
  unysRegion,
  kalosRegion,
  ...expansionRegions,
];

export const seedContent: GameContentData = withOwnLootTables({
  balance: {
    expeditions: {
      initialSlots: 2,
      maxSlots: 9,
      maxTeamSize: 6,
      maxDurationMinutes: 1440,
      encounterIntervalMinutes: 3,
      encounterIntervalGrowthMinutes: 0.5,
      lootIntervalMinutes: 6,
      lootIntervalGrowthMinutes: 1,
      berryDurationMinutes: 10,
    },
    capture: {
      globalMultiplier: 1,
      assumedHpFraction: 0.5,
      affinityBonusPerPokemon: 0.1,
      hiddenAbilityChance: 0.05,
    },
    shiny: {
      baseRateDenominator: 4096,
      chainBonusPerExpedition: 0.25,
      chainMaxMultiplier: 3,
      chainWindowMinutes: 120,
      chainPerfectIvThresholds: [5, 10, 15, 20],
      masudaMultiplier: 4,
    },
    pity: { weightBonusPerMiss: 0.05, maxMultiplier: 3 },
    xp: { multiplier: 1, happinessPerExpedition: 2 },
    breeding: {
      hatchMinutesPerCounter: 2,
      eggMinutes: 20,
      maxEggs: 6,
      pensionMaxEggs: 10,
      parentXpPerHour: 2000,
      inheritedIvCount: 3,
      hiddenAbilityInheritChance: 0.6,
      eggLevel: 1,
    },
    transfer: {
      candiesPerPokemon: 1,
      shinyBonusCandies: 10,
      candiesPerLevelStart: 5,
      candiesPerLevelEnd: 20,
    },
    daycare: { initialSlots: 1 },
    laboratory: { slots: 2 },
    center: { slots: 6, healMinutes: 30, beginnerHealMinutes: 2 },
    underground: undergroundSettings,
    heldItems: DEFAULT_HELD_ITEM_SETTINGS,
    museum: DEFAULT_MUSEUM_SETTINGS,
    casino: {
      ...DEFAULT_CASINO_SETTINGS,
      prizes: [
        { id: 'porygon', reward: { type: 'pokemon', speciesId: 137, level: 5 }, coins: 1_000 },
        // Un Pokémon de plus par région débloquée, au prix de Porygon.
        ...CASINO_REGION_PRIZES.map(([id, speciesId, regionId]) => ({
          id,
          reward: { type: 'pokemon' as const, speciesId, level: 5 },
          coins: 1_000,
          unlock: { type: 'regionUnlocked' as const, regionId },
        })),
        {
          id: 'rare-candy',
          reward: { type: 'item', itemId: 'rare-candy', quantity: 1 },
          coins: CASINO_RARE_CANDY_COINS,
        },
        ...MINTS.map(([nature]) => ({
          id: `${nature}-mint`,
          reward: { type: 'item' as const, itemId: `${nature}-mint`, quantity: 1 },
          coins: CASINO_MINT_COINS,
        })),
      ],
    },
    arenas: DEFAULT_ARENA_SETTINGS,
    battles: {
      maxTeamSize: 6,
      defaultTrainerIv: 15,
      cooldownMinutes: 240,
      xpMultiplier: 1,
      happinessOnWin: 3,
      happinessOnLoss: -2,
    },
    legendary: DEFAULT_LEGENDARY_SETTINGS,
    combat: combatSettings,
    dungeons: dungeonSettings,
    evolution: { tradeItemId: 'linking-cord', dayStartHour: 6, nightStartHour: 20 },
    newPlayer: {
      starterLevel: 5,
      startingCurrency: 0,
      startingInventory: [{ itemId: 'poke-ball', quantity: 20 }],
    },
    guilds: {
      creationCost: 100_000,
      maxMembers: 30,
      rejoinCooldownHours: 24,
      questUnlockedMembers: 2,
      questActiveDays: 7,
      quests: DEFAULT_GUILD_QUEST_TIERS,
      chestRolls: { bronze: 1, silver: 2, gold: 3 },
      chat: { minIntervalSeconds: 3, windowMinutes: 10, maxPerWindow: 20, retentionDays: 90 },
    },
    // Emplacements d'expédition et pensions en plus au fil du Pokédex de Kanto.
    facilityUnlocks: {
      expedition: [10, 50, 100].map((percent) => ({
        amount: 1,
        unlock: { type: 'regionDexPercent' as const, regionId: 'kanto', percent },
      })),
      daycare: [25, 75, 100].map((percent) => ({
        amount: 1,
        unlock: { type: 'regionDexPercent' as const, regionId: 'kanto', percent },
      })),
      incubator: [],
      laboratory: [],
      farm: [],
      center: [],
    },
    tabUnlocks: {
      daycare: { type: 'badgeCount', count: 2, regionId: 'kanto' },
      laboratory: { type: 'badgeCount', count: 3, regionId: 'kanto' },
      quests: { type: 'trainerDefeated', trainerId: 'maitre-blue' },
      dungeons: { type: 'badgeCount', count: 1, regionId: 'kalos' },
      farm: { type: 'regionUnlocked', regionId: 'hoenn' },
      underground: { type: 'regionUnlocked', regionId: 'sinnoh' },
      casino: { type: 'trainerDefeated', trainerId: 'blanche' },
      arenas: { type: 'regionUnlocked', regionId: 'unys' },
    },
    // Une couveuse par région entièrement complétée, +2 % d'XP pour les Pokémon de la région par
    // expédition complétée, +1 % de chromatique par expédition complétée en chromatique.
    expeditionCompletions: [
      {
        id: 'region-complete',
        name: 'Région complétée',
        scope: 'region',
        regionId: null,
        zoneId: null,
        shiny: false,
        rewards: {
          currency: 0,
          items: [],
          expeditionSlots: 0,
          daycareSlots: 0,
          incubators: 1,
          bonuses: [],
        },
        regionBonuses: [],
      },
      {
        id: 'expedition-complete',
        name: 'Expédition complétée',
        scope: 'zone',
        regionId: null,
        zoneId: null,
        shiny: false,
        rewards: {
          currency: 0,
          items: [],
          expeditionSlots: 0,
          daycareSlots: 0,
          incubators: 0,
          bonuses: [],
        },
        regionBonuses: [{ type: 'xp', percent: 2 }],
      },
      {
        id: 'expedition-chromatique',
        name: 'Expédition chromatique',
        scope: 'zone',
        regionId: null,
        zoneId: null,
        shiny: true,
        rewards: {
          currency: 0,
          items: [],
          expeditionSlots: 0,
          daycareSlots: 0,
          incubators: 0,
          bonuses: [{ type: 'shiny', percent: 1 }],
        },
        regionBonuses: [],
      },
    ],
  },
  regions,
  // Manaphy et Phione sont reproductibles dans les jeux : ici, un œuf copierait un fabuleux.
  speciesOverrides: [490, 489].map((speciesId) => ({
    speciesId,
    enabled: true,
    nameFr: null,
    habitat: null,
    rarity: null,
    breedable: false,
  })),
  abilities: [],
  items: withHeldBonuses(
    withSellPrices([
      {
        id: 'poke-ball',
        name: 'Poké Ball',
        description: 'La Ball de base.',
        icon: null,
        category: 'ball',
        rarity: 'common',
        effects: [{ type: 'ball', catchMultiplier: 1 }],
      },
      {
        id: 'great-ball',
        name: 'Super Ball',
        description: 'Plus efficace qu’une Poké Ball.',
        icon: null,
        category: 'ball',
        rarity: 'uncommon',
        effects: [{ type: 'ball', catchMultiplier: 1.5 }],
      },
      {
        id: 'ultra-ball',
        name: 'Hyper Ball',
        description: 'Plus efficace qu’une Super Ball.',
        icon: null,
        category: 'ball',
        rarity: 'rare',
        effects: [{ type: 'ball', catchMultiplier: 2 }],
      },
      {
        id: 'premier-ball',
        name: 'Honor Ball',
        description: 'Une Ball commémorative, offerte pour l’achat de 10 Poké Balls d’un coup.',
        icon: null,
        category: 'ball',
        rarity: 'uncommon',
        effects: [{ type: 'ball', catchMultiplier: 1 }],
      },
      // Pas encore obtenable : ni boutique ni butin.
      {
        id: 'master-ball',
        name: 'Master Ball',
        description: 'La meilleure Ball : elle capture à coup sûr.',
        icon: null,
        category: 'ball',
        rarity: 'legendary',
        effects: [{ type: 'ball', catchMultiplier: 255, guaranteed: true }],
      },
      // Pas encore obtenable : ni boutique ni butin.
      {
        id: 'rare-candy',
        name: 'Super Bonbon',
        description: 'Donné à un Pokémon : il monte d’un niveau.',
        icon: null,
        category: 'training',
        rarity: 'rare',
        effects: [{ type: 'levelUp', levels: 1 }],
      },
      {
        id: 'razz-berry',
        name: 'Baie Framby',
        description: 'Donnée au Pokémon sauvage avant le lancer : capture plus facile.',
        icon: null,
        category: 'berry',
        rarity: 'common',
        effects: [
          { type: 'captureBoost', multiplier: 1.5 },
          { type: 'berryPlant', minutes: 60, minYield: 1, maxYield: 3 },
        ],
      },
      {
        id: 'sitrus-berry',
        name: 'Baie Sitrus',
        description: 'Donnée en combat au Pokémon actif : lui rend un quart de ses PV.',
        icon: null,
        category: 'berry',
        rarity: 'uncommon',
        effects: [
          { type: 'battleHeal', fraction: 0.25, cooldownSeconds: 10 },
          { type: 'berryPlant', minutes: 60, minYield: 1, maxYield: 3 },
        ],
      },
      {
        id: 'pomeg-berry',
        name: 'Baie Grena',
        description: 'Donnée à un Pokémon : son bonheur augmente un peu.',
        icon: null,
        category: 'berry',
        rarity: 'uncommon',
        effects: [
          { type: 'happiness', amount: 1 },
          { type: 'berryPlant', minutes: 60, minYield: 1, maxYield: 3 },
        ],
      },
      {
        id: 'nanab-berry',
        name: 'Baie Nanana',
        description:
          'Emportée en expédition : plus de rencontres. Une baie par heure d’expédition.',
        icon: null,
        category: 'berry',
        rarity: 'uncommon',
        effects: [
          { type: 'encounterBoost', multiplier: 2 },
          { type: 'berryPlant', minutes: 60, minYield: 1, maxYield: 3 },
        ],
      },
      {
        id: 'moon-stone',
        name: 'Pierre Lune',
        description: 'Fait évoluer Nidorina, Nidorino, Mélofée et Rondoudou.',
        icon: null,
        category: 'evolution',
        rarity: 'rare',
        effects: [],
      },
      {
        id: 'water-stone',
        name: 'Pierre Eau',
        description: 'Fait évoluer Têtarte, Kokiyas, Stari et Évoli.',
        icon: null,
        category: 'evolution',
        rarity: 'rare',
        effects: [],
      },
      {
        id: 'thunder-stone',
        name: 'Pierre Foudre',
        description: 'Fait évoluer Pikachu et Évoli.',
        icon: null,
        category: 'evolution',
        rarity: 'rare',
        effects: [],
      },
      {
        id: 'fire-stone',
        name: 'Pierre Feu',
        description: 'Fait évoluer Goupix, Caninos et Évoli.',
        icon: null,
        category: 'evolution',
        rarity: 'rare',
        effects: [],
      },
      {
        id: 'leaf-stone',
        name: 'Pierre Plante',
        description: 'Fait évoluer Ortide, Boustiflor et Noeunoeuf.',
        icon: null,
        category: 'evolution',
        rarity: 'rare',
        effects: [],
      },
      {
        id: 'linking-cord',
        name: 'Câble Link',
        description:
          'Remplace l’échange : fait évoluer Kadabra, Machopeur, Gravalanch et Spectrum.',
        icon: null,
        category: 'evolution',
        rarity: 'epic',
        effects: [],
      },
      {
        id: 'everstone',
        name: 'Pierre Stase',
        description: 'Tenue par un parent en pension, elle transmet sa nature à l’œuf.',
        icon: null,
        category: 'breeding',
        rarity: 'rare',
        effects: [{ type: 'breedingNature', chance: 1 }],
      },
      {
        id: 'destiny-knot',
        name: 'Nœud Destin',
        description:
          'Tenu par un parent en pension : l’œuf hérite de 5 IV des parents au lieu de 3.',
        icon: null,
        category: 'breeding',
        rarity: 'epic',
        effects: [{ type: 'breedingIvs', count: 5 }],
      },
      {
        id: 'shiny-charm',
        name: 'Charme Chroma',
        description:
          'Il suffit de l’avoir dans son sac : les Pokémon chromatiques apparaissent 3 fois plus souvent.',
        icon: null,
        category: 'endgame',
        rarity: 'legendary',
        effects: [{ type: 'shinyCharm', multiplier: 3 }],
        museum: false,
      },
      {
        id: 'revive',
        name: 'Rappel',
        description: 'Ranime aussitôt un Pokémon K.O., sans passer par le Centre Pokémon.',
        icon: null,
        category: 'heal',
        rarity: 'uncommon',
        effects: [{ type: 'revive' }],
      },
      ...endgameItems(),
      ...fossilItems(),
      ...megaStoneItems(regions),
      ...expansionItems,
      ...heldBonusItems,
      ...plateItems,
    ]),
  )
    .concat(
      guildChestItems,
      questItems,
      formItems,
      formQuestItems,
      sinnohQuestItems,
      sinnohFormItems,
      unysQuestItems,
      unysFormItems,
      kalosQuestItems,
      kalosFormItems,
      [oddKeystone],
      artifactItems,
      [
        {
          id: 'parcelle-ferme',
          name: 'Parcelle de ferme',
          description:
            'Agrandit aussitôt la ferme à baies d’une parcelle. Son prix augmente à chaque achat.',
          icon: '/api/sprites/items/growth-mulch.png',
          category: 'misc',
          rarity: 'rare',
          // Jamais dans le sac : débloquée à l'achat.
          sellPrice: null,
          effects: [{ type: 'farmPlot', priceGrowth: 1.4 }],
        },
      ],
    )
    .map(withItemDefaults),
  lootTables: [
    {
      id: 'butin-route',
      name: 'Butin de route',
      entries: [
        loot('poke-ball', 0.7, 1, 3),
        loot('razz-berry', 0.02),
        loot('great-ball', 0.05),
        loot('nanab-berry', 0.015),
      ],
    },
    {
      id: 'butin-foret',
      name: 'Butin de forêt',
      entries: [
        loot('poke-ball', 0.7, 1, 3),
        loot('razz-berry', 0.02),
        loot('great-ball', 0.1),
        loot('everstone', 0.02),
        loot('pomeg-berry', 0.015),
        loot('sitrus-berry', 0.01),
      ],
    },
    { id: 'butin-grotte', name: 'Butin de grotte', entries: caveLoot() },
    // Fouilles : butin de grotte, plus des fossiles à restaurer au Laboratoire.
    {
      id: 'butin-fouilles',
      name: 'Butin de fouilles (Kanto)',
      entries: [
        ...caveLoot(),
        loot('helix-fossil', 0.04),
        loot('dome-fossil', 0.04),
        loot('old-amber', 0.015),
      ],
    },
    {
      id: 'butin-fouilles-hoenn',
      name: 'Butin de fouilles (Hoenn)',
      entries: [...caveLoot(), loot('root-fossil', 0.04), loot('claw-fossil', 0.04)],
    },
    {
      id: 'butin-fouilles-sinnoh',
      name: 'Butin de fouilles (Sinnoh)',
      entries: [...caveLoot(), loot('skull-fossil', 0.04), loot('armor-fossil', 0.04)],
    },
    {
      id: 'butin-fouilles-unys',
      name: 'Butin de fouilles (Unys)',
      entries: [...caveLoot(), loot('cover-fossil', 0.04), loot('plume-fossil', 0.04)],
    },
    {
      id: 'butin-fouilles-kalos',
      name: 'Butin de fouilles (Kalos)',
      entries: [...caveLoot(), loot('jaw-fossil', 0.04), loot('sail-fossil', 0.04)],
    },
    {
      id: 'butin-mer',
      name: 'Butin des berges',
      entries: [
        loot('poke-ball', 0.6, 2, 4),
        loot('great-ball', 0.25, 1, 2),
        loot('ultra-ball', 0.05),
        loot('water-stone', 0.03),
        loot('destiny-knot', 0.02),
        loot('sitrus-berry', 0.015),
        loot('nanab-berry', 0.01),
      ],
    },
    {
      id: 'butin-elite',
      name: 'Butin d’élite',
      entries: [
        loot('ultra-ball', 0.5, 1, 2),
        loot('great-ball', 0.4, 1, 3),
        loot('bottle-cap', 0.02),
        loot('ability-capsule', 0.01),
        ...MINTS.map(([nature]) => loot(`${nature}-mint`, 0.01)),
      ],
    },
    ...undergroundLootTables,
  ],
  zones: withQuestZoneSteps(
    withSpecialEncounters([
      ...kantoZones,
      ...johtoZones,
      ...hoennZones,
      ...sinnohZones,
      ...unysZones,
      ...kalosZones,
      ...expansionZones,
    ]),
  ),
  trainers: [
    ...kantoTrainers,
    ...johtoTrainers,
    ...hoennTrainers,
    ...sinnohTrainers,
    ...unysTrainers,
    ...kalosTrainers,
    ...expansionTrainers,
    ...questTrainers,
    ...formQuestTrainers,
    ...sinnohQuestTrainers,
    ...sinnohFormQuestTrainers,
    ...unysQuestTrainers,
    ...unysFormQuestTrainers,
    ...kalosQuestTrainers,
    ...kalosFormQuestTrainers,
  ],
  dungeons: seedDungeons(regions),
  shopCategories,
  shopEntries: [...shopEntries, ...expansionShopEntries, ...combatShopEntries],
  evolutionOverrides,
  collections: [...naturalFormCollections(regions), ...specialFormCollections(regions)],
  quests: [
    ...kantoQuests,
    ...johtoQuests,
    ...hoennQuests,
    ...hoennFormQuests,
    ...sinnohQuests,
    ...sinnohFormQuests,
    ...unysQuests,
    ...unysFormQuests,
    ...kalosQuests,
    ...kalosFormQuests,
  ],
  guildQuests,
  chestEntries,
});

function caveLoot(): LootEntry[] {
  return [
    loot('poke-ball', 0.6, 1, 3),
    loot('great-ball', 0.2, 1, 2),
    loot('moon-stone', 0.03),
    loot('everstone', 0.04),
  ];
}

/** Objet du seed : le prix de revente découle de la boutique (voir `withSellPrices`). */
type SeedItem = Omit<ItemInput, 'sellPrice'>;

/** Prix de revente : la moitié du prix boutique, sinon selon la rareté. */
/** Zones de quête : ouvertes après l'étape de leur quête indiquée par `QUEST_ZONE_STEPS`. */
function withQuestZoneSteps(zones: Zone[]): Zone[] {
  return zones.map((zone) => {
    const { unlock } = zone;
    if (unlock.type !== 'questStepsDone') return zone;
    const step = QUEST_ZONE_STEPS[unlock.questId];
    return step?.zoneId === zone.id ? { ...zone, unlock: { ...unlock, count: step.count } } : zone;
  });
}

function withSellPrices(items: SeedItem[]): ItemInput[] {
  const entries = [...shopEntries, ...expansionShopEntries];
  return items.map((item) => ({ ...item, sellPrice: suggestedSellPrice(item, entries) }));
}

/** Fossiles : trouvés en expédition, restaurés au Laboratoire (un Pokémon après quelques heures). */
function fossilItems(): SeedItem[] {
  const fossil = (
    id: string,
    name: string,
    speciesId: number,
    pokemonName: string,
    minutes: number,
    rarity: Item['rarity'],
  ): SeedItem => ({
    id,
    name,
    description: `Un fossile ancien. Le Laboratoire peut en faire renaître un ${pokemonName}.`,
    icon: null,
    category: 'fossil',
    rarity,
    effects: [{ type: 'fossil', speciesId, formId: null, level: 10, minutes }],
  });
  return [
    fossil('helix-fossil', 'Fossile Nautile', 138, 'Amonita', 120, 'rare'),
    fossil('dome-fossil', 'Fossile Dôme', 140, 'Kabuto', 120, 'rare'),
    fossil('old-amber', 'Vieil Ambre', 142, 'Ptéra', 240, 'epic'),
    fossil('root-fossil', 'Fossile Racine', 345, 'Lilia', 180, 'rare'),
    fossil('claw-fossil', 'Fossile Griffe', 347, 'Anorith', 180, 'rare'),
    fossil('skull-fossil', 'Fossile Crâne', 408, 'Kranidos', 180, 'rare'),
    fossil('armor-fossil', 'Fossile Armure', 410, 'Dinoclier', 180, 'rare'),
    fossil('cover-fossil', 'Fossile Plaque', 564, 'Carapagos', 180, 'rare'),
    fossil('plume-fossil', 'Fossile Plume', 566, 'Arkéapti', 180, 'rare'),
    fossil('jaw-fossil', 'Fossile Mâchoire', 696, 'Ptyranidur', 180, 'rare'),
    fossil('sail-fossil', 'Fossile Nageoire', 698, 'Amagara', 180, 'rare'),
  ];
}

/** Objets endgame (docs/plans/PLAN.md, section 2.7) : Capsules, Aromates, Pilule et Patch Talent. */
function endgameItems(): SeedItem[] {
  const item = (
    id: string,
    name: string,
    description: string,
    rarity: Item['rarity'],
    effects: Item['effects'],
  ): SeedItem => ({ id, name, description, icon: null, category: 'endgame', rarity, effects });
  return [
    item(
      'bottle-cap',
      'Capsule d’Argent',
      'Utilisée sur un Pokémon : un IV au choix passe à 31.',
      'epic',
      [{ type: 'ivCap', all: false }],
    ),
    item(
      'gold-bottle-cap',
      'Capsule d’Or',
      'Utilisée sur un Pokémon : ses 6 IV passent à 31.',
      'legendary',
      [{ type: 'ivCap', all: true }],
    ),
    ...MINTS.map(([nature, label]) =>
      item(
        `${nature}-mint`,
        `Aromate ${label}`,
        `Utilisé sur un Pokémon : sa nature effective devient ${label}.`,
        'epic',
        [{ type: 'mint', nature }],
      ),
    ),
    item(
      'ability-capsule',
      'Pilule Talent',
      'Utilisée sur un Pokémon : il obtient un talent normal au hasard, ou passe à l’autre s’il en a déjà un.',
      'epic',
      [{ type: 'abilityChange', hidden: false }],
    ),
    item(
      'ability-patch',
      'Patch Talent',
      'Utilisé sur un Pokémon : il obtient son talent caché.',
      'legendary',
      [{ type: 'abilityChange', hidden: true }],
    ),
  ];
}
