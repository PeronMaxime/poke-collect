import { DEFAULT_LEGENDARY_BATTLE } from '../schemas';
import type { ItemInput, LootTable, UndergroundSettings } from '../schemas';
import { otherHeldLoot, plateItems, typeItemsLoot } from './held-items';
import { zygardeCells } from './kalos-quests';
import { loot } from './loot';
import { motismaAppliances } from './sinnoh-quests';
import { genesectDrives } from './unys-quests';

/**
 * Souterrains : trois paliers, traversés au fil de la fouille, chacun avec deux zones ouvertes à
 * tous (la première par défaut, l'autre au choix du joueur au départ) et parfois une zone ouverte
 * par une quête. Palier 1 (les deux premières heures) : les Galeries (pierres de Kanto) ou
 * la Grotte Cristalline (les autres pierres), avec le Sachet Senteur ou le Chantibonbon une fois
 * Kalos débloquée ; palier 2 (de 2 h à 10 h) : les Profondeurs (objets de
 * type), les Cavernes Oubliées (les autres objets tenus, la Clé de Voûte) ou le Laboratoire de
 * Charon (quête des appareils de Motisma) ; palier 3 (après 10 h) : le Cœur de la Terre (objets
 * d'évolution à tenir des premières régions), la Faille Magmatique (ceux de Sinnoh) ou les Strates
 * Originelles (quête des Plaques d'Arceus, `sinnoh-quests.ts`) ou l'Atelier Plasma (quête des Modules
 * de Genesect, `unys-quests.ts`) ou le Nid des Cellules (quête des formes de Zygarde,
 * `kalos-quests.ts`). Artefacts (`artifacts.ts`) et fossiles n'ont pas de zone à eux : ils se
 * mêlent aux autres objets, d'autant plus profond qu'ils sont précieux ou rares (`MIXED`). D'autres
 * zones s'ajouteront aux paliers (ouvertes par leur région ou une quête, `unlock`). Même contenu
 * que les migrations des souterrains (0160, 0163 : zones et galerie unique, 0166 : objets tenus,
 * 0174 : Strates Originelles, 0175 : paliers, 0181 : Laboratoire de Charon, 0185 : Clé de Voûte,
 * 0187 : artefacts, 0189 : répartition des zones, 0219 : Atelier Plasma, 0233 : Kalos,
 * 0237 et 0238 : Sachet Senteur et Chantibonbon), à garder en phase.
 */

/** Pierres d'évolution de Kanto, dans les Galeries. */
const FIRST_STONES = ['fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone'];

/** Pierres plus rares (dont celles de Sinnoh), dans la Grotte Cristalline. */
const RARE_STONES = ['sun-stone', 'ice-stone', 'dawn-stone', 'dusk-stone', 'shiny-stone'];

/** Chance d'une pierre rare par coup de pioche, et des objets d'évolution de Kalos. */
const RARE_STONE_CHANCE = 0.015;

/**
 * Objets à tenir ou à échanger pour évoluer, dans le Cœur de la Terre : ceux des premières régions
 * (et la Bel'Écaille, le Câble Link). La Pierre Ovale n'y est pas : elle ne s'obtient nulle part,
 * pour garder Leveinard au Parc Safari (docs/DECISIONS.md).
 */
const HELD_ITEMS = [
  'kings-rock',
  'metal-coat',
  'dragon-scale',
  'up-grade',
  'deep-sea-tooth',
  'deep-sea-scale',
  'prism-scale',
  'linking-cord',
];

/** Objets d'évolution à tenir de Sinnoh, dans la Faille Magmatique. */
const SINNOH_HELD_ITEMS = [
  'protector',
  'electirizer',
  'magmarizer',
  'dubious-disc',
  'reaper-cloth',
  'razor-claw',
  'razor-fang',
];

/**
 * Clé de Voûte : trouvée dans les Cavernes Oubliées, elle invoque Spiritomb depuis le sac
 * (consommée au lancement du combat), à affronter comme un légendaire puis à capturer d'une seule
 * Ball. Même contenu que la migration 0185, à garder en phase.
 */
export const oddKeystone: ItemInput = {
  id: 'odd-keystone',
  name: 'Clé de Voûte',
  description:
    'Une pierre étrange où sommeillent 108 esprits. Utilisée depuis le sac, elle invoque Spiritomb pour un combat.',
  icon: null,
  category: 'misc',
  rarity: 'epic',
  sellPrice: null,
  effects: [
    {
      type: 'summon',
      speciesId: 442,
      formId: null,
      level: 60,
      perfectIvs: 3,
      battle: {
        ...DEFAULT_LEGENDARY_BATTLE,
        hpMultiplier: 4,
        captureChance: 40,
        requiredTypes: [],
      },
    },
  ],
};

/** Chance de la Clé de Voûte par coup de pioche dans les Cavernes Oubliées. */
const ODD_KEYSTONE_CHANCE = 0.01;

/**
 * Artefacts et fossiles mêlés aux zones ouvertes à tous, avec leur chance par coup de pioche,
 * répartis au hasard entre les deux zones ouvertes à tous de chaque palier (pas dans celles d'une
 * quête). Palier 1 (6 coups de pioche au plus, à
 * trois Pokémon) : les artefacts les moins chers (6 %, 4 % à 1 000) et les fossiles courants (4 %,
 * comme les sites de fouilles des expéditions). Palier 2 (24 coups au plus) : les artefacts de prix
 * moyen et les fossiles rares, à des chances moindres d'autant. Palier 3 (42 coups au plus) : les
 * artefacts les plus chers, d'autant plus rares qu'ils sont précieux. Les souterrains s'ouvrent
 * avec Sinnoh : les fossiles de Kanto, Hoenn et Sinnoh sont alors tous débloqués. Ceux des régions
 * suivantes (Unys : Plaque et Plume ; Kalos : Mâchoire et Nageoire) sont des butins supplémentaires de leur zone, ouverts avec
 * leur région, pour ne pas donner leurs Pokémon avant elle.
 */
const MIXED: Record<string, [id: string, chance: number][]> = {
  galeries: [
    ['polished-mud-ball', 0.06],
    ['silver-leaf', 0.06],
    ['pearl', 0.04],
    ['relic-copper', 0.04],
    ['helix-fossil', 0.04],
    ['claw-fossil', 0.04],
  ],
  grotte: [
    ['tiny-mushroom', 0.06],
    ['beach-glass', 0.06],
    ['stardust', 0.04],
    ['gold-leaf', 0.04],
    ['dome-fossil', 0.04],
    ['root-fossil', 0.04],
  ],
  profondeurs: [
    ['big-mushroom', 0.015],
    ['star-piece', 0.015],
    ['big-pearl', 0.01],
    ['relic-silver', 0.01],
    ['skull-fossil', 0.015],
    ['old-amber', 0.008],
  ],
  cavernes: [
    ['strange-souvenir', 0.015],
    ['rare-bone', 0.015],
    ['nugget', 0.01],
    ['balm-mushroom', 0.01],
    ['armor-fossil', 0.015],
  ],
  coeur: [
    ['relic-gold', 0.01],
    ['comet-shard', 0.008],
    ['relic-vase', 0.003],
    ['relic-statue', 0.0015],
  ],
  faille: [
    ['pearl-string', 0.008],
    ['big-nugget', 0.006],
    ['relic-band', 0.002],
    ['relic-crown', 0.001],
  ],
};

/** Entrées d'artefacts et de fossiles d'une zone de `MIXED`. */
const mixed = (zone: string) => MIXED[zone]!.map(([id, chance]) => loot(id, chance));

/** Tables de butin des zones des souterrains. */
export const undergroundLootTables: LootTable[] = [
  {
    id: 'butin-souterrains-galeries',
    name: 'Souterrains — Galeries',
    entries: [...FIRST_STONES.map((id) => loot(id, 0.02)), ...mixed('galeries')],
  },
  {
    id: 'butin-souterrains-grotte-cristalline',
    name: 'Souterrains — Grotte Cristalline',
    entries: [...RARE_STONES.map((id) => loot(id, RARE_STONE_CHANCE)), ...mixed('grotte')],
  },
  {
    id: 'butin-souterrains-profondeurs',
    name: 'Souterrains — Profondeurs',
    entries: [...typeItemsLoot, ...mixed('profondeurs')],
  },
  {
    id: 'butin-souterrains-cavernes-oubliees',
    name: 'Souterrains — Cavernes Oubliées',
    entries: [...otherHeldLoot, loot(oddKeystone.id, ODD_KEYSTONE_CHANCE), ...mixed('cavernes')],
  },
  {
    id: 'butin-souterrains-labo-charon',
    name: 'Souterrains — Laboratoire de Charon',
    entries: motismaAppliances.map((item) => loot(item.id, 0.02)),
  },
  {
    id: 'butin-souterrains-coeur',
    name: 'Souterrains — Cœur de la Terre',
    entries: [...HELD_ITEMS.map((id) => loot(id, 0.006)), ...mixed('coeur')],
  },
  {
    id: 'butin-souterrains-faille-magmatique',
    name: 'Souterrains — Faille Magmatique',
    entries: [...SINNOH_HELD_ITEMS.map((id) => loot(id, 0.006)), ...mixed('faille')],
  },
  // Butins supplémentaires, une fois leur région débloquée : les objets d'évolution de Kalos (à la
  // chance d'une pierre rare), puis les fossiles rares d'Unys et de Kalos.
  {
    id: 'butin-souterrains-galeries-kalos',
    name: 'Souterrains — Galeries (Kalos)',
    entries: [loot('sachet', RARE_STONE_CHANCE)], // Fluvetin → Cocotine
  },
  {
    id: 'butin-souterrains-grotte-kalos',
    name: 'Souterrains — Grotte Cristalline (Kalos)',
    entries: [loot('whipped-dream', RARE_STONE_CHANCE)], // Sucroquin → Cupcanaille
  },
  {
    id: 'butin-souterrains-profondeurs-unys',
    name: 'Souterrains — Profondeurs (Unys)',
    entries: [loot('cover-fossil', 0.015)],
  },
  {
    id: 'butin-souterrains-cavernes-unys',
    name: 'Souterrains — Cavernes Oubliées (Unys)',
    entries: [loot('plume-fossil', 0.015)],
  },
  {
    id: 'butin-souterrains-profondeurs-kalos',
    name: 'Souterrains — Profondeurs (Kalos)',
    entries: [loot('jaw-fossil', 0.015)],
  },
  {
    id: 'butin-souterrains-cavernes-kalos',
    name: 'Souterrains — Cavernes Oubliées (Kalos)',
    entries: [loot('sail-fossil', 0.015)],
  },
  {
    id: 'butin-souterrains-strates',
    name: 'Souterrains — Strates Originelles',
    entries: plateItems.map((item) => loot(item.id, 0.01)),
  },
  {
    id: 'butin-souterrains-atelier-plasma',
    name: 'Souterrains — Atelier Plasma',
    entries: genesectDrives.map((item) => loot(item.id, 0.02)),
  },
  {
    id: 'butin-souterrains-nid-cellules',
    name: 'Souterrains — Nid des Cellules',
    entries: zygardeCells.map((item) => loot(item.id, 0.02)),
  },
];

/**
 * Une seule galerie, trois Pokémon Sol au plus, de 1 à 24 heures ; un coup de pioche par Pokémon et
 * par heure.
 */
export const undergroundSettings: UndergroundSettings = {
  maxTeamSize: 3,
  requiredType: 'ground',
  minMinutes: 60,
  maxMinutes: 1440,
  digMinutes: 60,
  tiers: [
    {
      id: 'galeries',
      name: 'Galeries',
      level: 1,
      minMinutes: 0,
      lootTableId: 'butin-souterrains-galeries',
      extraLoot: [
        {
          id: 'galeries-kalos',
          lootTableId: 'butin-souterrains-galeries-kalos',
          unlock: { type: 'regionUnlocked', regionId: 'kalos' },
        },
      ],
    },
    {
      id: 'grotte-cristalline',
      name: 'Grotte Cristalline',
      level: 1,
      minMinutes: 0,
      lootTableId: 'butin-souterrains-grotte-cristalline',
      extraLoot: [
        {
          id: 'grotte-cristalline-kalos',
          lootTableId: 'butin-souterrains-grotte-kalos',
          unlock: { type: 'regionUnlocked', regionId: 'kalos' },
        },
      ],
    },
    {
      id: 'profondeurs',
      name: 'Profondeurs',
      level: 2,
      minMinutes: 120,
      lootTableId: 'butin-souterrains-profondeurs',
      extraLoot: [
        {
          id: 'profondeurs-unys',
          lootTableId: 'butin-souterrains-profondeurs-unys',
          unlock: { type: 'regionUnlocked', regionId: 'unys' },
        },
        {
          id: 'profondeurs-kalos',
          lootTableId: 'butin-souterrains-profondeurs-kalos',
          unlock: { type: 'regionUnlocked', regionId: 'kalos' },
        },
      ],
    },
    {
      id: 'cavernes-oubliees',
      name: 'Cavernes Oubliées',
      level: 2,
      minMinutes: 120,
      lootTableId: 'butin-souterrains-cavernes-oubliees',
      extraLoot: [
        {
          id: 'cavernes-oubliees-unys',
          lootTableId: 'butin-souterrains-cavernes-unys',
          unlock: { type: 'regionUnlocked', regionId: 'unys' },
        },
        {
          id: 'cavernes-oubliees-kalos',
          lootTableId: 'butin-souterrains-cavernes-kalos',
          unlock: { type: 'regionUnlocked', regionId: 'kalos' },
        },
      ],
    },
    {
      id: 'laboratoire-charon',
      name: 'Laboratoire de Charon',
      level: 2,
      minMinutes: 120,
      lootTableId: 'butin-souterrains-labo-charon',
      unlock: { type: 'questCompleted', questId: 'motisma' },
    },
    {
      id: 'coeur',
      name: 'Cœur de la Terre',
      level: 3,
      minMinutes: 600,
      lootTableId: 'butin-souterrains-coeur',
    },
    {
      id: 'faille-magmatique',
      name: 'Faille Magmatique',
      level: 3,
      minMinutes: 600,
      lootTableId: 'butin-souterrains-faille-magmatique',
    },
    {
      id: 'strates-originelles',
      name: 'Strates Originelles',
      level: 3,
      minMinutes: 600,
      lootTableId: 'butin-souterrains-strates',
      unlock: { type: 'questCompleted', questId: 'plaques-arceus' },
    },
    {
      id: 'atelier-plasma',
      name: 'Atelier Plasma',
      level: 3,
      minMinutes: 600,
      lootTableId: 'butin-souterrains-atelier-plasma',
      unlock: { type: 'questCompleted', questId: 'genesect-modules' },
    },
    {
      id: 'nid-cellules',
      name: 'Nid des Cellules',
      level: 3,
      minMinutes: 600,
      lootTableId: 'butin-souterrains-nid-cellules',
      unlock: { type: 'questCompleted', questId: 'zygarde-formes' },
    },
  ],
};
