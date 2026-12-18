import { STAT_NAMES, growthRates, natures } from '@poke/data';
import type { Nature, Species, StatName, Stats } from '@poke/data';
import type { GameContext } from './context';
import { femaleFormId } from './forms';
import type { HeldItem } from './held-items';
import type { Rng } from './rng';

/**
 * Un Pokémon et ses chiffres : statistiques, PE, courbes d'XP, et génération d'un Pokémon neuf
 * (chromatique, IV, nature, talent, sexe).
 *
 * Statistiques : la formule des jeux d'origine, sans EV.
 *   stat = floor((2 × base + IV) × niveau / 100) + 5, puis × 1,1 ou × 0,9 selon la nature
 *   PV   = floor((2 × base + IV) × niveau / 100) + niveau + 10
 *
 * PE (puissance d'expédition) : la somme des six statistiques. C'est la mesure de force utilisée
 * partout (zones, dresseurs, classements).
 *
 * Réglage : `balance.capture.hiddenAbilityChance` (chance qu'un talent tiré soit le talent caché).
 */

/** Sexe d'un Pokémon ; `genderless` pour les espèces asexuées. */
export type Gender = 'male' | 'female' | 'genderless';

/** Pokémon possédé (ou généré), indépendamment de son stockage en base. */
export interface PokemonInstance {
  speciesId: number;
  /** Forme alternative ou régionale (identifiant PokéAPI `pokemon`) ; absente = forme par défaut. */
  formId?: number | null;
  level: number;
  xp: number;
  ivs: Stats;
  nature: string;
  ability: string;
  isShiny: boolean;
  gender: Gender;
  happiness: number;
  /** Objet tenu à bonus et son niveau (`held-items.ts`) ; absent = aucun. */
  heldItem?: HeldItem | null;
}

/** Niveau maximal d'un Pokémon. */
export const MAX_LEVEL = 100;
/** Valeur d'un IV parfait. */
export const MAX_IV = 31;

// --- Natures et statistiques ---------------------------------------------------

const naturesByName = new Map(natures.map((n) => [n.name, n]));

/** Nature par son nom (celui de PokéAPI), ou `undefined`. */
export function getNature(name: string): Nature | undefined {
  return naturesByName.get(name);
}

/** +10 % / −10 % selon la nature (les PV ne sont jamais affectés). */
export function natureModifier(nature: string, stat: StatName): number {
  const n = naturesByName.get(nature);
  if (!n || n.increasedStat === n.decreasedStat) return 1;
  if (n.increasedStat === stat) return 1.1;
  if (n.decreasedStat === stat) return 0.9;
  return 1;
}

/** Statistiques réelles (formule officielle, sans EV). */
export function computeStats(
  species: Pick<Species, 'baseStats'>,
  { level, ivs, nature }: Pick<PokemonInstance, 'level' | 'ivs' | 'nature'>,
): Stats {
  const stats = {} as Stats;
  for (const stat of STAT_NAMES) {
    const core = Math.floor(((2 * species.baseStats[stat] + ivs[stat]) * level) / 100);
    stats[stat] =
      stat === 'hp' ? core + level + 10 : Math.floor((core + 5) * natureModifier(nature, stat));
  }
  return stats;
}

/** Puissance d'expédition (PE) : somme des statistiques réelles. */
export function expeditionPower(stats: Stats): number {
  return STAT_NAMES.reduce((sum, stat) => sum + stats[stat], 0);
}

/** PE d'un Pokémon : somme de ses statistiques réelles (espèce, niveau, IV, nature). */
export function pokemonPower(
  species: Pick<Species, 'baseStats'>,
  pokemon: Pick<PokemonInstance, 'level' | 'ivs' | 'nature'>,
): number {
  return expeditionPower(computeStats(species, pokemon));
}

// --- Expérience ---------------------------------------------------------------------

const xpTables = new Map(growthRates.map((g) => [g.name, g.experienceByLevel]));

function xpTable(growthRate: string): number[] {
  const table = xpTables.get(growthRate);
  if (!table) throw new Error(`Courbe d'XP inconnue : ${growthRate}`);
  return table;
}

/** XP totale nécessaire pour atteindre `level`. */
export function xpForLevel(growthRate: string, level: number): number {
  const table = xpTable(growthRate);
  return table[Math.min(Math.max(level, 1), table.length) - 1]!;
}

/** Niveau correspondant à une XP totale. */
export function levelForXp(growthRate: string, xp: number): number {
  const table = xpTable(growthRate);
  let level = 1;
  while (level < table.length && table[level]! <= xp) level++;
  return level;
}

// --- Génération ---------------------------------------------------------------------

/** Six IV tirés au hasard, chacun de 0 à 31. */
function rollIvs(rng: Rng): Stats {
  const ivs = {} as Stats;
  for (const stat of STAT_NAMES) ivs[stat] = rng.int(0, MAX_IV);
  return ivs;
}

/** `count` statistiques tirées au hasard passent à 31 (ordre des tirages figé). */
export function withPerfectIvs(rng: Rng, ivs: Stats, count: number): Stats {
  const stats = [...STAT_NAMES];
  const result = { ...ivs };
  for (let i = 0; i < Math.min(count, stats.length); i++) {
    const j = rng.int(i, stats.length - 1);
    [stats[i], stats[j]] = [stats[j]!, stats[i]!];
    result[stats[i]!] = MAX_IV;
  }
  return result;
}

/**
 * Sexe tiré selon le `genderRate` de l'espèce : huitièmes de chances d'être femelle ; négatif =
 * asexué.
 */
function rollGender(rng: Rng, genderRate: number): Gender {
  if (genderRate < 0) return 'genderless';
  return rng.next() < genderRate / 8 ? 'female' : 'male';
}

/**
 * Talent d'un Pokémon qui n'en a pas : les Pokémon du joueur arrivent sans talent et le débloquent
 * avec une Pilule ou un Patch Talent. Les Pokémon adverses (donjons, dresseurs) gardent le leur.
 */
export const NO_ABILITY = '';

/**
 * Talent tiré parmi ceux de l'espèce : un talent caché avec la probabilité `hiddenChance`
 * (toujours, si l'espèce n'a que des talents cachés), sinon un talent normal. Consomme toujours
 * deux tirages.
 */
function rollAbility(rng: Rng, species: Species, hiddenChance: number): string {
  const regular = species.abilities.filter((a) => !a.isHidden);
  const hidden = species.abilities.filter((a) => a.isHidden);
  const roll = rng.next();
  if (hidden.length > 0 && (regular.length === 0 || roll < hiddenChance)) {
    return hidden[rng.int(0, hidden.length - 1)]!.name;
  }
  return regular[rng.int(0, regular.length - 1)]?.name ?? 'none';
}

/**
 * Génère un Pokémon (sauvage, starter…). L'ordre des tirages est figé :
 * le changer modifierait les résultats des seeds déjà enregistrés. Chez une espèce dont
 * l'apparence suit le sexe (Viskuse), la forme femelle demandée donne une femelle, et la forme par
 * défaut prend la forme du sexe tiré.
 */
export function generatePokemon(
  ctx: GameContext,
  rng: Rng,
  speciesId: number,
  level: number,
  { shinyProbability, formId = null }: { shinyProbability: number; formId?: number | null },
): PokemonInstance {
  const species = ctx.species(speciesId, formId);
  if (!species) throw new Error(`Espèce inconnue : ${speciesId}`);
  const isShiny = rng.chance(shinyProbability);
  const ivs = rollIvs(rng);
  const nature = natures[rng.int(0, natures.length - 1)]!.name;
  const ability = rollAbility(rng, species, ctx.balance.capture.hiddenAbilityChance);
  let gender = rollGender(rng, species.genderRate);
  let form = species.form?.id ?? null;
  const female = femaleFormId(speciesId);
  if (female !== undefined) {
    if (form === female && species.genderRate > 0) gender = 'female';
    else if (form === null && gender === 'female') form = female;
  }
  return {
    speciesId,
    formId: form,
    level,
    xp: xpForLevel(species.growthRate, level),
    ivs,
    nature,
    ability,
    isShiny,
    gender,
    happiness: species.baseHappiness ?? 0,
  };
}
