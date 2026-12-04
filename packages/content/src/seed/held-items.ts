import type { HeldBonusKind, Item, ItemInput, ItemEffect, LootEntry } from '../schemas';
import { loot } from './loot';

/**
 * Objets tenus à bonus : un objet par type (sans les encens), les bonus de combat (Vive Griffe,
 * Lentilscope, Bandeau Muscle, Lunettes Sages, Ceinture Pro, Restes) et de progression (Œuf Chance,
 * Pièce Rune, Grelot Zen). Tous se trouvent au palier 2 des souterrains : les objets de type dans
 * les Profondeurs, les autres dans les Cavernes Oubliées (0189). La Peau Métal,
 * déjà objet d'évolution, devient aussi l'objet de type Acier (`withHeldBonuses`). Même contenu que
 * les migrations des objets tenus (0166, Restes : 0179), à garder en phase ; les Plaques d'Arceus
 * (`plateItems`), avec la migration 0168, se trouvent dans les Strates Originelles des souterrains
 * (0174).
 */

/** Effet d'objet tenu : `percent` % au niveau maximal. */
const bonus = (
  kind: HeldBonusKind,
  percent: number,
  attackType?: string,
): Extract<ItemEffect, { type: 'heldBonus' }> => ({
  type: 'heldBonus',
  bonus: kind,
  ...(attackType && { attackType }),
  percent,
});

/** Bonus des objets de type au niveau maximal (dégâts des attaques du type, en %). */
const TYPE_BONUS_PERCENT = 20;

/** Objets de type : identifiant, nom, type renforcé et texte officiel. */
const TYPE_ITEMS: [id: string, name: string, type: string, description: string][] = [
  [
    'silver-powder',
    'Poudre Argentée',
    'bug',
    'De la poudre d’argent brillante qui augmente la puissance des capacités de type Insecte.',
  ],
  [
    'soft-sand',
    'Sable Doux',
    'ground',
    'Du sable fin et soyeux qui augmente la puissance des capacités de type Sol.',
  ],
  [
    'hard-stone',
    'Pierre Dure',
    'rock',
    'Une pierre incassable qui augmente la puissance des capacités de type Roche.',
  ],
  [
    'miracle-seed',
    'Graine Miracle',
    'grass',
    'Une graine remplie de vie qui augmente la puissance des capacités de type Plante.',
  ],
  [
    'black-glasses',
    'Lunettes Noires',
    'dark',
    'Une paire de lunettes à l’aspect louche qui augmente la puissance des capacités de type Ténèbres.',
  ],
  [
    'black-belt',
    'Ceinture Noire',
    'fighting',
    'Une ceinture d’art martial qui augmente la puissance des capacités de type Combat.',
  ],
  [
    'magnet',
    'Aimant',
    'electric',
    'Un aimant puissant qui augmente la puissance des capacités de type Électrik.',
  ],
  [
    'mystic-water',
    'Eau Mystique',
    'water',
    'Une gemme en forme de goutte d’eau qui augmente la puissance des capacités de type Eau.',
  ],
  [
    'sharp-beak',
    'Bec Pointu',
    'flying',
    'Un bec long et pointu qui augmente la puissance des capacités de type Vol.',
  ],
  [
    'poison-barb',
    'Pic Venin',
    'poison',
    'Un petit pic empoisonné qui augmente la puissance des capacités de type Poison.',
  ],
  [
    'never-melt-ice',
    'Glace Éternelle',
    'ice',
    'Un morceau de glace qui réfléchit la chaleur et augmente la puissance des capacités de type Glace.',
  ],
  [
    'spell-tag',
    'Rune Sort',
    'ghost',
    'Un talisman sinistre et étrange qui augmente la puissance des capacités de type Spectre.',
  ],
  [
    'twisted-spoon',
    'Cuillère Tordue',
    'psychic',
    'Une cuillère contenant un pouvoir télékinétique qui augmente la puissance des capacités de type Psy.',
  ],
  [
    'charcoal',
    'Charbon',
    'fire',
    'Un combustible qui augmente la puissance des capacités de type Feu.',
  ],
  [
    'dragon-fang',
    'Croc Dragon',
    'dragon',
    'Un croc dur et pointu qui augmente la puissance des capacités de type Dragon.',
  ],
  [
    'silk-scarf',
    'Mouchoir Soie',
    'normal',
    'Un mouchoir somptueux qui augmente la puissance des capacités de type Normal.',
  ],
  [
    'fairy-feather',
    'Plume Enchantée',
    'fairy',
    'Cette plume augmente la puissance des capacités de type Fée. Elle brille d’une pâle lueur lorsqu’on l’expose à la lumière.',
  ],
];

/** Objet tenu du seed (prix de revente selon la rareté). */
const heldItem = (
  id: string,
  name: string,
  description: string,
  rarity: Item['rarity'],
  effect: ItemEffect,
): Omit<ItemInput, 'sellPrice'> => ({
  id,
  name,
  description: `Objet à tenir. ${description}`,
  icon: null,
  category: 'heldItem',
  rarity,
  effects: [effect],
});

/** Les objets tenus à bonus nouveaux (la Peau Métal existe déjà : `withHeldBonuses`). */
export const heldBonusItems: Omit<ItemInput, 'sellPrice'>[] = [
  ...TYPE_ITEMS.map(([id, name, type, description]) =>
    heldItem(id, name, description, 'rare', bonus('typeDamage', TYPE_BONUS_PERCENT, type)),
  ),
  heldItem(
    'quick-claw',
    'Vive Griffe',
    'Une griffe légère mais tranchante qui augmente la Vitesse du porteur en combat.',
    'rare',
    bonus('speed', 20),
  ),
  heldItem(
    'scope-lens',
    'Lentilscope',
    'Une lentille qui augmente le taux de critiques du porteur.',
    'rare',
    bonus('critChance', 20),
  ),
  heldItem(
    'muscle-band',
    'Bandeau Muscle',
    'Un bandeau qui augmente la puissance des capacités physiques.',
    'rare',
    bonus('physicalDamage', 20),
  ),
  heldItem(
    'wise-glasses',
    'Lunettes Sages',
    'Une paire de lunettes épaisses qui augmente la puissance des capacités spéciales.',
    'rare',
    bonus('specialDamage', 20),
  ),
  heldItem(
    'expert-belt',
    'Ceinture Pro',
    'Une ceinture usée qui augmente la puissance des capacités super efficaces.',
    'rare',
    bonus('superEffectiveDamage', 20),
  ),
  heldItem(
    'lucky-egg',
    'Œuf Chance',
    'Un œuf rempli de joie qui augmente l’expérience gagnée par le porteur.',
    'epic',
    bonus('xp', 50),
  ),
  heldItem(
    'amulet-coin',
    'Pièce Rune',
    'Augmente l’argent gagné en combat si le porteur est dans l’équipe.',
    'epic',
    bonus('money', 50),
  ),
  heldItem(
    'soothe-bell',
    'Grelot Zen',
    'Un grelot dont le carillon calme le porteur et multiplie ses gains de bonheur.',
    'epic',
    bonus('happiness', 200),
  ),
  heldItem(
    'leftovers',
    'Restes',
    'Le porteur récupère régulièrement quelques PV en combat.',
    'rare',
    // 1/16 de ses PV max toutes les 5 s au niveau maximal.
    { ...bonus('hpRegen', 6.25), intervalSeconds: 5 },
  ),
];

/**
 * Plaques : comme un objet de type (+20 % aux attaques du type), mais Arceus seul les tient et en
 * prend le type (effet `typeChange`, talent Multi-Type). Elles se trouvent dans les Strates
 * Originelles des souterrains (`underground.ts`, palier 3), ouvertes par la quête des Plaques
 * d'Arceus. Les Plaques Renouveau et Légende (Légendes Pokémon : Arceus) n'y sont pas.
 */
const PLATES: [id: string, name: string, type: string, typeName: string][] = [
  ['flame-plate', 'Plaque Flamme', 'fire', 'Feu'],
  ['splash-plate', 'Plaque Hydro', 'water', 'Eau'],
  ['zap-plate', 'Plaque Volt', 'electric', 'Électrik'],
  ['meadow-plate', 'Plaque Herbe', 'grass', 'Plante'],
  ['icicle-plate', 'Plaque Glace', 'ice', 'Glace'],
  ['fist-plate', 'Plaque Poing', 'fighting', 'Combat'],
  ['toxic-plate', 'Plaque Toxicité', 'poison', 'Poison'],
  ['earth-plate', 'Plaque Terre', 'ground', 'Sol'],
  ['sky-plate', 'Plaque Ciel', 'flying', 'Vol'],
  ['mind-plate', 'Plaque Esprit', 'psychic', 'Psy'],
  ['insect-plate', 'Plaque Insecte', 'bug', 'Insecte'],
  ['stone-plate', 'Plaque Roc', 'rock', 'Roche'],
  ['spooky-plate', 'Plaque Fantôme', 'ghost', 'Spectre'],
  ['draco-plate', 'Plaque Draco', 'dragon', 'Dragon'],
  ['dread-plate', 'Plaque Ombre', 'dark', 'Ténèbres'],
  ['iron-plate', 'Plaque Fer', 'steel', 'Acier'],
  ['pixie-plate', 'Plaque Pixie', 'fairy', 'Fée'],
];

/** Les 17 Plaques d'Arceus, objets tenus qui changent aussi son type. */
export const plateItems: Omit<ItemInput, 'sellPrice'>[] = PLATES.map(
  ([id, name, type, typeName]) => ({
    ...heldItem(
      id,
      name,
      `Une tablette en pierre augmentant la puissance des capacités de type ${typeName}. Tenue par Arceus, elle lui donne son type.`,
      'epic',
      bonus('typeDamage', TYPE_BONUS_PERCENT, type),
    ),
    effects: [
      bonus('typeDamage', TYPE_BONUS_PERCENT, type),
      { type: 'typeChange', pokemonType: type },
    ],
  }),
);

/** Peau Métal : objet d'évolution (Onix, Insécateur) et objet de type Acier. */
const METAL_COAT_ID = 'metal-coat';

/** Ajoute l'effet d'objet de type Acier à la Peau Métal, rangée avec les objets tenus. */
export function withHeldBonuses<T extends Pick<ItemInput, 'id' | 'category' | 'effects'>>(
  items: T[],
): T[] {
  return items.map((item) =>
    item.id === METAL_COAT_ID
      ? {
          ...item,
          category: 'heldItem',
          effects: [...item.effects, bonus('typeDamage', TYPE_BONUS_PERCENT, 'steel')],
        }
      : item,
  );
}

/** Chance de chaque objet tenu par coup de pioche au palier 2 des souterrains. */
const DEPTHS_CHANCE = 0.02;

/** Profondeurs : les objets de type, Peau Métal (objet de type Acier) comprise. */
export const typeItemsLoot: LootEntry[] = [
  ...heldBonusItems.slice(0, TYPE_ITEMS.length).map((item) => loot(item.id, DEPTHS_CHANCE)),
  loot(METAL_COAT_ID, DEPTHS_CHANCE),
];

/** Cavernes Oubliées : les autres objets tenus à bonus (combat, progression). */
export const otherHeldLoot: LootEntry[] = heldBonusItems
  .slice(TYPE_ITEMS.length)
  .map((item) => loot(item.id, DEPTHS_CHANCE));
