import type { ItemStack, UndergroundSettings, UndergroundTier } from '@poke/content';
import { abilityModifier, activityAbilityEffects } from './abilities';
import type { AbilityHolder } from './abilities';
import type { GameContext } from './context';
import { addStacks, rollLoot, tableChances } from './expedition/loot';
import type { ItemChance } from './expedition/loot';
import { isUnlocked } from './progress';
import type { PlayerProgress } from './progress';
import { createRng } from './rng';

/**
 * Souterrains : des Pokémon du type exigé (Sol) creusent dans la galerie pendant une durée choisie
 * au départ. Ils descendent au fil du temps de palier en palier (selon la durée d'entrée de
 * chacun), dans la zone choisie au départ pour chaque palier : son parcours (Galeries, Profondeurs
 * ou Laboratoire de Charon, puis Cœur de la Terre ou Strates Originelles). Chaque Pokémon donne un coup de pioche toutes les
 * `digMinutes` minutes, qui ne tire que dans la table de la zone où il se trouve à ce moment : plus
 * la fouille est longue, plus elle descend, vers des objets plus rares. Le résultat se calcule à la
 * réclamation, à partir de la graine tirée au départ, du parcours et des bonus de talents figés au
 * même moment (cadence de chacun, descente de l'équipe, fouille gardée au rappel).
 */

/** Marge des arrondis : un coup de pioche qui tombe pile sur une minute ne doit pas glisser. */
const EPS = 1e-9;

/**
 * Bonus des talents d'une fouille, figés au départ. `rates` : cadence de chaque Pokémon, dans
 * l'ordre de l'équipe, en % (+50 = un coup de pioche toutes les 40 min au lieu de 60) ;
 * `descent` : vitesse de descente de l'équipe, en % (+50 = chaque zone atteinte en deux tiers du
 * temps) ; `keepOnRecall` : rappelée avant la fin, la fouille rapporte ce qu'elle a trouvé.
 */
export interface DigBonuses {
  rates: number[];
  descent: number;
  keepOnRecall: boolean;
}

/** Aucun bonus, pour une équipe de `teamSize` Pokémon (fouilles d'avant les talents de fouille). */
export function noDigBonuses(teamSize: number): DigBonuses {
  return { rates: Array.from({ length: teamSize }, () => 0), descent: 0, keepOnRecall: false };
}

/**
 * Bonus que les talents de l'équipe (dans l'ordre d'envoi) donnent à sa fouille : la cadence est
 * propre à chaque Pokémon (plus celle donnée à toute l'équipe), la descente s'additionne entre
 * membres sans plafond, un seul talent qui garde la fouille au rappel suffit (Roc Solide).
 */
export function digBonuses(ctx: GameContext, team: readonly AbilityHolder[]): DigBonuses {
  const env = { activity: 'underground' as const, team };
  return {
    rates: team.map((_, i) => abilityModifier(ctx, env, 'digRate', i)),
    descent: abilityModifier(ctx, env, 'digDescent'),
    keepOnRecall: activityAbilityEffects(ctx, env).some(
      ({ effect }) => effect.type === 'keepDigOnRecall',
    ),
  };
}

/** Multiplicateur d'un bonus en % (+50 → ×1,5), jamais négatif. */
const factor = (percent: number) => Math.max(0, 1 + percent / 100);

/** Ce qu'une fouille enregistre au départ, et dont son résultat dépend. */
export interface DigPlan {
  seed: number;
  /** Durée de fouille : choisie au départ, ou écoulée au rappel (Roc Solide). */
  minutes: number;
  /** Bonus des talents, figés au départ (une cadence par Pokémon envoyé). */
  bonuses: DigBonuses;
  /** Zones et butins supplémentaires ouverts au joueur au départ (conditions remplies). */
  tierIds: readonly string[];
  /** Parcours choisi au départ : une zone par palier ; un palier absent prend sa zone par défaut. */
  route?: readonly string[];
}

/** Un palier des souterrains : son numéro, sa durée d'entrée et ses zones (la première par défaut). */
export interface UndergroundLevel {
  level: number;
  minMinutes: number;
  tiers: UndergroundTier[];
}

/** Paliers des souterrains, du moins profond au plus profond, avec leurs zones dans l'ordre. */
export function undergroundLevels(
  settings: Pick<UndergroundSettings, 'tiers'>,
): UndergroundLevel[] {
  const levels = new Map<number, UndergroundTier[]>();
  for (const tier of settings.tiers)
    levels.set(tier.level, [...(levels.get(tier.level) ?? []), tier]);
  return [...levels]
    .sort(([a], [b]) => a - b)
    .map(([level, tiers]) => ({ level, minMinutes: tiers[0]!.minMinutes, tiers }));
}

/**
 * Zones du parcours d'une fouille, une par palier : celle que `route` choisit pour ce palier, sinon
 * la zone par défaut (la première). Un identifiant inconnu (zone retirée du contenu) est ignoré.
 */
export function digRoute(
  settings: Pick<UndergroundSettings, 'tiers'>,
  route: readonly string[] = [],
): UndergroundTier[] {
  return undergroundLevels(settings).map(
    ({ tiers }) => tiers.find((t) => route.includes(t.id)) ?? tiers[0]!,
  );
}

/**
 * Parcours accepté au départ : des zones connues, une au plus par palier, chacune ouverte au joueur
 * (`tierIds` : zones ouvertes au départ) ou zone par défaut de son palier.
 */
export function isValidDigRoute(
  ctx: GameContext,
  route: readonly string[],
  tierIds: readonly string[],
): boolean {
  const levels = undergroundLevels(ctx.balance.underground);
  const seen = new Set<number>();
  return route.every((id) => {
    const level = levels.find((l) => l.tiers.some((t) => t.id === id));
    if (!level || seen.has(level.level)) return false;
    seen.add(level.level);
    return tierIds.includes(id) || level.tiers[0]!.id === id;
  });
}

/** Le Pokémon peut creuser : sa forme a le type exigé par les souterrains. */
export function canDig(ctx: GameContext, pokemon: { speciesId: number; formId?: number | null }) {
  const types = ctx.species(pokemon.speciesId, pokemon.formId)?.types ?? [];
  return types.includes(ctx.balance.underground.requiredType);
}

/**
 * Durée acceptée au départ : un nombre entier de minutes, de la durée la plus courte permise à
 * l'équipe (`minDigMinutes`, selon la cadence de chacun, `rates`) à la durée maximale réglée.
 */
export function isValidDigDuration(
  ctx: GameContext,
  minutes: number,
  rates: readonly number[],
): boolean {
  return (
    Number.isInteger(minutes) &&
    minutes >= minDigMinutes(ctx, rates) &&
    minutes <= ctx.balance.underground.maxMinutes
  );
}

/**
 * Durée la plus courte permise : la durée minimale réglée, ou plus tôt le premier coup de pioche du
 * Pokémon le plus rapide de l'équipe (Piège Sable : 46 min au lieu de 1 h). Sans Pokémon, la
 * cadence de base.
 */
export function minDigMinutes(ctx: GameContext, rates: readonly number[]): number {
  const { minMinutes } = ctx.balance.underground;
  const fastest = Math.min(...teamRates(rates).map((r) => strokeMinutes(ctx, r)));
  return Number.isFinite(fastest)
    ? Math.min(minMinutes, Math.ceil((1 - EPS) * fastest))
    : minMinutes;
}

/**
 * Zones ouvertes au joueur (sans condition, ou dont la condition est remplie), suivies des butins
 * supplémentaires ouverts de toutes les zones. Évalués au départ d'une fouille et enregistrés avec
 * elle.
 */
export function openTierIds(ctx: GameContext, progress: PlayerProgress): string[] {
  const { tiers } = ctx.balance.underground;
  return [
    ...tiers.filter((t) => !t.unlock || isUnlocked(ctx, t.unlock, progress)).map((t) => t.id),
    ...tiers
      .flatMap((t) => t.extraLoot ?? [])
      .filter((e) => isUnlocked(ctx, e.unlock, progress))
      .map((e) => e.id),
  ];
}

/** Une zone ou un butin supplémentaire au moins demande l'avancement du joueur. */
export function undergroundNeedsProgress(ctx: GameContext): boolean {
  return ctx.balance.underground.tiers.some((t) => t.unlock || (t.extraLoot ?? []).length > 0);
}

/**
 * Tables tirées à chaque coup de pioche dans une zone : la sienne, puis ses butins
 * supplémentaires ouverts (`open` : zones et butins ouverts au départ). Une zone fermée, ou une
 * table inconnue, ne donne rien.
 */
function tierTables(ctx: GameContext, tier: UndergroundTier, open: ReadonlySet<string>) {
  if (!open.has(tier.id)) return [];
  const ids = [
    tier.lootTableId,
    ...(tier.extraLoot ?? []).filter((e) => open.has(e.id)).map((e) => e.lootTableId),
  ];
  return ids.flatMap((id) => {
    const table = ctx.lootTable(id);
    return table ? [table] : [];
  });
}

/** Cadences de l'équipe ; sans Pokémon, la cadence de base (0 %). */
const teamRates = (rates: readonly number[]) => (rates.length > 0 ? rates : [0]);

/**
 * Minutes entre deux coups de pioche d'un Pokémon de cadence `rate` (%), pas forcément entières
 * (+33 % : 45,1 min) ; Infinity s'il ne creuse plus (cadence de −100 % ou moins).
 */
export function strokeMinutes(ctx: GameContext, rate: number): number {
  const f = factor(rate);
  return f > 0 ? ctx.balance.underground.digMinutes / f : Infinity;
}

/**
 * Durées où s'arrête l'ascenseur de la fenêtre de départ, croissantes : chaque minute entière où
 * tombe un coup de pioche d'un Pokémon de l'équipe (la plus courte durée qui le compte), de la
 * durée la plus courte permise (`minDigMinutes`, toujours un arrêt) à la durée maximale. Sans
 * Pokémon, la cadence de base. La descente n'y entre pas.
 */
export function digStops(ctx: GameContext, rates: readonly number[]): number[] {
  const { maxMinutes } = ctx.balance.underground;
  const lowest = minDigMinutes(ctx, rates);
  const stops = new Set([lowest]);
  for (const rate of teamRates(rates)) {
    const step = strokeMinutes(ctx, rate);
    for (let k = 1; (k - EPS) * step <= maxMinutes; k++) {
      const at = Math.ceil((k - EPS) * step);
      if (at > lowest && at <= maxMinutes) stops.add(at);
    }
  }
  return [...stops].sort((a, b) => a - b);
}

/** Coups de pioche d'une fouille : un par Pokémon à chaque intervalle entier de sa cadence. */
export function digCount(ctx: GameContext, minutes: number, bonuses: DigBonuses): number {
  return bonuses.rates.reduce(
    (sum, rate) => sum + Math.floor(minutes / strokeMinutes(ctx, rate) + EPS),
    0,
  );
}

/**
 * Une étape de la fouille : les zones du parcours où se trouvent les Pokémon de la minute `from`
 * (incluse) à la minute `to`.
 */
export interface UndergroundZone {
  /** Zones du parcours dont c'est la durée d'entrée (aucune : début de fouille sans objet). */
  tiers: UndergroundTier[];
  from: number;
  to: number;
}

/**
 * Étapes de la minute 0 à `maxMinutes` sur le parcours choisi (`digRoute`), dans l'ordre de la
 * descente. Avec une vitesse de descente (`descent`, en %), chaque palier est atteint plus tôt :
 * après sa durée d'entrée divisée par le multiplicateur, arrondie à la minute supérieure (+50 % :
 * 120 min → 80, 600 → 400). Des paliers atteints à la même minute partagent une étape ; ceux
 * atteints à `maxMinutes` ou après n'en ont pas. Sans palier dès la minute 0, la fouille commence
 * par une étape vide.
 */
export function undergroundZones(
  settings: Pick<UndergroundSettings, 'maxMinutes' | 'tiers'>,
  descent = 0,
  route: readonly string[] = [],
): UndergroundZone[] {
  const max = settings.maxMinutes;
  const f = factor(descent);
  const reachedAt = (minutes: number) =>
    minutes === 0 ? 0 : f > 0 ? Math.ceil(minutes / f - EPS) : Infinity;
  const starts = new Map<number, UndergroundTier[]>();
  for (const tier of digRoute(settings, route)) {
    const start = reachedAt(tier.minMinutes);
    if (start >= max) continue;
    starts.set(start, [...(starts.get(start) ?? []), tier]);
  }
  if (!starts.has(0)) starts.set(0, []);
  const sorted = [...starts].sort(([a], [b]) => a - b);
  return sorted.map(([from, tiers], i) => ({ tiers, from, to: sorted[i + 1]?.[0] ?? max }));
}

/** Indice de la zone où sont les Pokémon à la minute donnée de la fouille (bornée à la plage). */
export function zoneIndexAt(zones: readonly UndergroundZone[], minute: number): number {
  const i = zones.findLastIndex((z) => z.from <= minute);
  return Math.max(0, i);
}

/**
 * Coups de pioche de toute l'équipe dans chaque étape (même ordre que `undergroundZones` avec la
 * même descente et le même parcours). Le k-ième coup de pioche d'un Pokémon (k = 1, 2…) tombe à
 * la minute k × sa cadence, au bout de son intervalle, et compte dans l'étape où était l'équipe
 * juste avant : un coup qui tombe pile à l'entrée d'une étape compte dans la précédente. Ainsi une
 * zone avancée par la descente reçoit les coups de pioche qui y tombent, même si leur intervalle a
 * commencé plus haut (Ruée Sable, 2 h : un coup dans les Galeries, un dans les Profondeurs).
 */
export function zoneDigCounts(
  ctx: GameContext,
  minutes: number,
  bonuses: DigBonuses,
  route: readonly string[] = [],
): number[] {
  const zones = undergroundZones(ctx.balance.underground, bonuses.descent, route);
  const counts = zones.map(() => 0);
  for (const rate of bonuses.rates) {
    const step = strokeMinutes(ctx, rate);
    const strokes = Math.floor(minutes / step + EPS);
    zones.forEach((zone, i) => {
      // Coups tombés au plus tard à l'entrée de l'étape, puis au plus tard à sa sortie.
      const before = Math.floor(zone.from / step + EPS);
      const until = Math.min(strokes, Math.floor(zone.to / step + EPS));
      counts[i]! += Math.max(0, until - before);
    });
  }
  return counts;
}

/**
 * Objets rapportés par une fouille arrivée à son terme : chaque coup de pioche tire dans les tables
 * de chaque zone ouverte de son étape (`tierTables`), sur le parcours choisi (une zone fermée au
 * joueur, ou sans table, ne donne rien). Même graine, même contenu, même parcours, même butin.
 */
export function resolveDig(ctx: GameContext, plan: DigPlan): ItemStack[] {
  const rng = createRng(plan.seed);
  const open = new Set(plan.tierIds);
  const route = plan.route ?? [];
  const counts = zoneDigCounts(ctx, plan.minutes, plan.bonuses, route);
  const found = new Map<string, number>();
  const zones = undergroundZones(ctx.balance.underground, plan.bonuses.descent, route);
  zones.forEach((zone, i) => {
    const tables = zone.tiers.flatMap((t) => tierTables(ctx, t, open));
    for (let d = 0; d < counts[i]!; d++) {
      for (const table of tables) addStacks(found, rollLoot(rng, table));
    }
  });
  return [...found].map(([itemId, quantity]) => ({ itemId, quantity }));
}

/**
 * Aperçu d'une fouille (pour l'affichage) : chaque zone ouverte du parcours, atteinte ou non avant
 * la fin de la fouille, avec les coups de pioche donnés dans son étape, ses objets et la chance de
 * trouver chacun au moins une fois (0 sans coup de pioche dans la zone).
 */
export function digPreview(
  ctx: GameContext,
  minutes: number,
  bonuses: DigBonuses,
  tierIds: readonly string[],
  route: readonly string[] = [],
): { tier: UndergroundTier; reached: boolean; digs: number; items: ItemChance[] }[] {
  const open = new Set(tierIds);
  const settings = ctx.balance.underground;
  const zones = undergroundZones(settings, bonuses.descent, route);
  const counts = zoneDigCounts(ctx, minutes, bonuses, route);
  return digRoute(settings, route)
    .filter((t) => open.has(t.id))
    .map((tier) => {
      const i = zones.findIndex((z) => z.tiers.includes(tier));
      const reached = i !== -1 && zones[i]!.from < minutes;
      const digs = i === -1 ? 0 : counts[i]!;
      const items = tierTables(ctx, tier, open).flatMap((table) => tableChances(table, digs));
      return { tier, reached, digs, items };
    });
}
