import { GUILD_QUEST_DIFFICULTIES } from '@poke/content';
import type {
  ChestEntry,
  ChestRarity,
  GuildChatSettings,
  GuildObjective,
  GuildQuest,
  GuildQuestDifficulty,
  GuildQuestGoal,
  GuildQuestPeriod,
  ItemStack,
} from '@poke/content';
import type { GameContext } from './context';
import { isUnlocked } from './progress';
import type { PlayerProgress } from './progress';
import { createRng } from './rng';
import { textSeed } from './roaming';

/**
 * Guildes : jour et semaine des quêtes (de minuit à minuit, du lundi 0 h au lundi suivant, heure de
 * Paris), tirage des quêtes (selon l'avancée des membres actifs), progression des objectifs et ouverture
 * des coffres.
 */

/** Fuseau horaire des quêtes de guilde : remise à zéro à minuit (et le lundi à minuit) à Paris. */
const GUILD_TIME_ZONE = 'Europe/Paris';

/** Longueur minimale du nom d'une guilde. */
export const GUILD_NAME_MIN = 3;
/** Longueur maximale du nom d'une guilde. */
export const GUILD_NAME_MAX = 24;
/** Longueur maximale de la description d'une guilde. */
export const GUILD_DESCRIPTION_MAX = 200;
/** Longueur maximale d'un message du fil de la guilde. */
export const GUILD_MESSAGE_MAX = 500;

/** Rôle d'un membre : chef, officier ou simple membre. */
export type GuildRole = 'leader' | 'officer' | 'member';
/** Entrée dans la guilde : libre, ou sur candidature. */
export type GuildJoinMode = 'open' | 'request';

const DAY_MS = 24 * 3_600_000;

const zoneFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: GUILD_TIME_ZONE,
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
});

/** Décalage (ms) de l'heure de Paris sur UTC à cet instant (+1 h en hiver, +2 h en été). */
function zoneOffset(at: number): number {
  const parts = Object.fromEntries(
    zoneFormat.formatToParts(new Date(at)).map((p) => [p.type, Number(p.value)]),
  );
  const local = Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  );
  return local - Math.floor(at / 1000) * 1000;
}

/** Instant de minuit (heure de Paris) du jour donné en « date locale » (UTC à 0 h). */
function zoneMidnight(localDay: number): Date {
  const guess = localDay - zoneOffset(localDay);
  return new Date(localDay - zoneOffset(guess));
}

/** Un jour ou une semaine de guilde : la période pendant laquelle valent ses quêtes. */
export interface GuildPeriod {
  /** Jour, ou lundi de la semaine (AAAA-MM-JJ, heure de Paris) : identifiant de la période. */
  id: string;
  startsAt: Date;
  /** Minuit suivant, ou lundi suivant à minuit : remise à zéro des quêtes. */
  endsAt: Date;
}

/** Jour (heure de Paris) contenant cet instant, à minuit UTC, et son jour de la semaine. */
function localDay(now: Date | number): { day: number; weekday: number } {
  const at = new Date(now).getTime();
  const local = new Date(at + zoneOffset(at));
  return {
    day: Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()),
    weekday: local.getUTCDay(),
  };
}

function period(start: number, days: number): GuildPeriod {
  return {
    id: new Date(start).toISOString().slice(0, 10),
    startsAt: zoneMidnight(start),
    endsAt: zoneMidnight(start + days * DAY_MS),
  };
}

/** Semaine de guilde contenant cet instant. */
export function guildWeek(now: Date | number): GuildPeriod {
  const { day, weekday } = localDay(now);
  return period(day - ((weekday + 6) % 7) * DAY_MS, 7);
}

/** Jour de guilde contenant cet instant. */
export function guildDay(now: Date | number): GuildPeriod {
  return period(localDay(now).day, 1);
}

/** Jour ou semaine de guilde contenant cet instant. */
export function guildPeriod(kind: GuildQuestPeriod, now: Date | number): GuildPeriod {
  return kind === 'daily' ? guildDay(now) : guildWeek(now);
}

/** Objectif d'une quête (pour sa période) pour une guilde de `memberCount` membres. */
export function guildQuestTarget(goal: GuildQuestGoal, memberCount: number): number {
  return Math.max(goal.minCount, goal.countPerMember * Math.max(1, memberCount));
}

/** Quête tirée pour la période (figée : les retouches de l'admin valent au tirage suivant). */
export interface GuildQuestDraw {
  period: GuildQuestPeriod;
  slot: number;
  questId: string;
  name: string;
  description: string;
  difficulty: GuildQuestDifficulty;
  /** Coffre gagné. */
  rarity: ChestRarity;
  objective: GuildObjective;
  target: number;
}

/** Membres d'une guilde au moment du tirage : leur nombre, et combien remplissent chaque condition. */
export interface GuildDrawMembers {
  /** Tous les membres, actifs ou non (l'objectif des quêtes en dépend). */
  count: number;
  /**
   * Membres actifs : une quête à débloquer en demande au plus autant (0 s'il n'y a pas de quête à
   * débloquer : ils ne sont alors pas comptés).
   */
  active: number;
  /**
   * Par quête à débloquer (identifiant) : membres actifs qui remplissent sa condition (absente : 0).
   * Les quêtes sans condition n'y figurent pas.
   */
  unlocked: Record<string, number>;
}

/**
 * Quêtes de guilde actives qui ont une condition de déblocage : l'avancée des membres n'est à lire
 * que s'il y en a.
 */
export function guildQuestsToUnlock(ctx: GameContext): GuildQuest[] {
  return ctx.guildQuests.filter((q) => q.enabled && q.unlock.type !== 'always');
}

/**
 * Instant après lequel un membre vu pour la dernière fois compte comme actif
 * (`questActiveDays` jours avant `now`) : un membre parti ne débloque plus de quête.
 */
export function guildActiveSince(ctx: GameContext, now: Date): Date {
  return new Date(now.getTime() - ctx.balance.guilds.questActiveDays * DAY_MS);
}

/**
 * Membres de la guilde au tirage : `count` membres en tout, dont `active` (l'avancée des membres
 * actifs) ; seules les quêtes de `quests` sont comptées.
 */
export function guildDrawMembers(
  ctx: GameContext,
  count: number,
  active: readonly PlayerProgress[],
  quests: readonly Pick<GuildQuest, 'id' | 'unlock'>[] = guildQuestsToUnlock(ctx),
): GuildDrawMembers {
  return {
    count,
    active: active.length,
    unlocked: Object.fromEntries(
      quests.map((q) => [q.id, active.filter((p) => isUnlocked(ctx, q.unlock, p)).length]),
    ),
  };
}

/**
 * La quête peut-elle être tirée pour cette guilde ? Oui si elle n'a pas de condition, sinon si
 * `questUnlockedMembers` membres actifs la remplissent (tous les membres actifs s'ils sont moins
 * nombreux, au moins un) : les inactifs ne comptent pas, une guilde dont un seul membre est actif
 * est traitée comme une guilde d'un membre.
 */
export function isGuildQuestAvailable(
  ctx: GameContext,
  quest: Pick<GuildQuest, 'id' | 'unlock'>,
  members: GuildDrawMembers,
): boolean {
  if (quest.unlock.type === 'always') return true;
  const needed = Math.max(1, Math.min(ctx.balance.guilds.questUnlockedMembers, members.active));
  return (members.unlocked[quest.id] ?? 0) >= needed;
}

/**
 * Quêtes du jour ou de la semaine d'une guilde : pour chaque difficulté (facile, difficile),
 * autant de modèles actifs (avec un objectif pour la période, et à la portée de ses membres :
 * `isGuildQuestAvailable`) que l'équilibrage en demande, tirés sans remise. Le tirage ne dépend
 * que de la guilde, de la période et de l'avancée des membres : deux demandes simultanées donnent
 * les mêmes quêtes.
 */
export function drawGuildQuests(
  ctx: GameContext,
  guildId: string,
  kind: GuildQuestPeriod,
  periodId: string,
  members: GuildDrawMembers,
): GuildQuestDraw[] {
  const rng = createRng(textSeed(`${guildId}:${kind}:${periodId}`));
  const draws: GuildQuestDraw[] = [];
  for (const difficulty of GUILD_QUEST_DIFFICULTIES) {
    const pool = ctx.guildQuests.filter(
      (q) =>
        q.enabled &&
        q.difficulty === difficulty &&
        q[kind] &&
        isGuildQuestAvailable(ctx, q, members),
    );
    const { count, chest } = ctx.balance.guilds.quests[kind][difficulty];
    for (let i = 0; i < count && pool.length > 0; i++) {
      const [quest] = pool.splice(rng.int(0, pool.length - 1), 1);
      draws.push({
        period: kind,
        slot: draws.length,
        questId: quest!.id,
        name: quest!.name,
        description: quest!.description,
        difficulty,
        rarity: chest,
        objective: quest!.objective,
        target: guildQuestTarget(quest![kind]!, members.count),
      });
    }
  }
  return draws;
}

/** Ce qu'une action d'un membre a accompli (expédition, combat, donjon, éclosion…). */
export interface GuildActivity {
  /** Pokémon obtenus par capture. */
  caught?: readonly { speciesId: number; formId?: number | null }[];
  expeditions?: number;
  battlesWon?: number;
  dungeonsWon?: number;
  eggsHatched?: number;
  money?: number;
}

/** Avancée d'un objectif de quête de guilde par une action. */
export function guildObjectiveAmount(
  ctx: GameContext,
  objective: GuildObjective,
  activity: GuildActivity,
): number {
  switch (objective.type) {
    case 'catchPokemon': {
      const caught = activity.caught ?? [];
      if (!objective.pokemonType) return caught.length;
      return caught.filter((p) =>
        ctx.species(p.speciesId, p.formId)?.types.includes(objective.pokemonType!),
      ).length;
    }
    case 'expeditions':
      return activity.expeditions ?? 0;
    case 'battlesWon':
      return activity.battlesWon ?? 0;
    case 'dungeonsWon':
      return activity.dungeonsWon ?? 0;
    case 'eggsHatched':
      return activity.eggsHatched ?? 0;
    case 'moneyEarned':
      return Math.max(0, Math.floor(activity.money ?? 0));
  }
}

/** Lots qu'un joueur peut tirer d'un coffre de cette rareté (activés, objet connu, débloqués). */
export function chestCandidates(
  ctx: GameContext,
  rarity: ChestRarity,
  progress: PlayerProgress,
): ChestEntry[] {
  return ctx.chestEntries.filter(
    (e) =>
      e.enabled &&
      e.rarity === rarity &&
      !!ctx.item(e.itemId) &&
      isUnlocked(ctx, e.unlock, progress),
  );
}

/**
 * Ouvre `count` coffres de cette rareté : chaque coffre tire `chestRolls` lots (avec remise)
 * parmi les lots débloqués. Objets regroupés par identifiant, dans l'ordre d'apparition.
 */
export function openGuildChests(
  ctx: GameContext,
  rarity: ChestRarity,
  progress: PlayerProgress,
  count: number,
  seed: number,
): ItemStack[] {
  const candidates = chestCandidates(ctx, rarity, progress);
  if (candidates.length === 0) return [];
  const rng = createRng(seed);
  const rolls = ctx.balance.guilds.chestRolls[rarity] * count;
  const totals = new Map<string, number>();
  for (let i = 0; i < rolls; i++) {
    const entry = rng.weighted(candidates.map((e) => ({ value: e, weight: e.weight })));
    totals.set(entry.itemId, (totals.get(entry.itemId) ?? 0) + entry.lotSize);
  }
  return [...totals].map(([itemId, quantity]) => ({ itemId, quantity }));
}

/**
 * Attente avant qu'un joueur puisse écrire dans la discussion, en secondes entières (0 : il peut
 * écrire). Deux limites : `minIntervalSeconds` depuis son dernier message, et au plus
 * `maxPerWindow` messages sur les `windowMinutes` écoulées. `recent` : les dates de ses derniers
 * messages, dans n'importe quel ordre (les `maxPerWindow` plus récents suffisent).
 */
export function guildMessageWaitSeconds(
  chat: GuildChatSettings,
  recent: readonly Date[],
  now: Date,
): number {
  const at = now.getTime();
  const times = recent.map((d) => d.getTime()).sort((a, b) => b - a);
  const last = times[0];
  let waitMs = last === undefined ? 0 : last + chat.minIntervalSeconds * 1000 - at;
  const windowMs = chat.windowMinutes * 60_000;
  const inWindow = times.filter((t) => t > at - windowMs);
  // Le plus ancien des `maxPerWindow` derniers messages doit sortir de la fenêtre.
  const oldestCounted = inWindow[chat.maxPerWindow - 1];
  if (oldestCounted !== undefined) waitMs = Math.max(waitMs, oldestCounted + windowMs - at);
  return waitMs > 0 ? Math.ceil(waitMs / 1000) : 0;
}

/** Date avant laquelle les messages de la discussion sont purgés (`retentionDays` écoulés). */
export function guildMessagesPurgeBefore(chat: GuildChatSettings, now: Date): Date {
  return new Date(now.getTime() - chat.retentionDays * DAY_MS);
}
