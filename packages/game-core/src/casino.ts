import { SLOT_SYMBOLS } from '@poke/content';
import type { CasinoPrize, CasinoSettings, SlotSymbol } from '@poke/content';
import type { GameContext } from './context';
import { generatePokemon } from './pokemon';
import { isUnlocked } from './progress';
import type { PlayerProgress } from './progress';
import type { PokemonInstance } from './pokemon';
import { createRng } from './rng';
import { shinyProbability } from './shiny';

/**
 * Casino : la machine à sous (grille de 3 × 3, cinq lignes jouées à chaque partie), son taux de
 * retour exact, le prix des jetons et le Pokémon d'un lot. Tout part des réglages
 * `balance.casino` ; le tirage d'une partie ne dépend que de sa graine.
 */

/** Une ligne de la machine : trois cases `[rangée, colonne]`, une par rouleau. */
type SlotLine = readonly [
  readonly [number, number],
  readonly [number, number],
  readonly [number, number],
];

/** Les cinq lignes jouées : haut, milieu, bas, puis les deux diagonales. */
export const SLOT_LINES = [
  {
    id: 'top',
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
  },
  {
    id: 'middle',
    cells: [
      [1, 0],
      [1, 1],
      [1, 2],
    ],
  },
  {
    id: 'bottom',
    cells: [
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  },
  {
    id: 'diagonal-down',
    cells: [
      [0, 0],
      [1, 1],
      [2, 2],
    ],
  },
  {
    id: 'diagonal-up',
    cells: [
      [2, 0],
      [1, 1],
      [0, 2],
    ],
  },
] as const satisfies readonly { id: string; cells: SlotLine }[];

export type SlotLineId = (typeof SLOT_LINES)[number]['id'];

/** Grille affichée : trois rangées (haut, milieu, bas) de trois symboles (un par rouleau). */
export type SlotGrid = SlotSymbol[][];

/** Ligne gagnante : trois fois `symbol`, qui rapporte `coins` jetons. */
export interface SlotWin {
  line: SlotLineId;
  symbol: SlotSymbol;
  coins: number;
}

/** Résultat d'une partie : grille, lignes gagnantes et gain total (0 si aucune). */
export interface SlotSpin {
  grid: SlotGrid;
  wins: SlotWin[];
  won: number;
}

/** Symboles et leur poids, dans l'ordre de `SLOT_SYMBOLS` (le tirage en dépend). */
const weightedSymbols = (settings: CasinoSettings) =>
  SLOT_SYMBOLS.map((value) => ({ value, weight: settings.symbols[value].weight }));

/**
 * Lignes gagnantes d'une grille pour une mise : chaque ligne de trois symboles identiques rapporte
 * mise × gain du symbole (plusieurs lignes peuvent gagner à la fois).
 */
export function slotWins(settings: CasinoSettings, grid: SlotGrid, bet: number): SlotWin[] {
  const wins: SlotWin[] = [];
  for (const line of SLOT_LINES) {
    const [a, b, c] = line.cells.map(([row, col]) => grid[row]![col]!);
    if (a !== b || b !== c) continue;
    const coins = bet * settings.symbols[a!].payout;
    if (coins > 0) wins.push({ line: line.id, symbol: a!, coins });
  }
  return wins;
}

/**
 * Une partie : neuf cases tirées une à une (rangée par rangée), chacune indépendamment selon le
 * poids des symboles. L'ordre des tirages est figé : le changer changerait les parties rejouées.
 */
export function spinSlots(settings: CasinoSettings, seed: number, bet: number): SlotSpin {
  const rng = createRng(seed);
  const symbols = weightedSymbols(settings);
  const grid = [0, 1, 2].map(() => [0, 1, 2].map(() => rng.weighted(symbols)));
  const wins = slotWins(settings, grid, bet);
  return { grid, wins, won: wins.reduce((sum, w) => sum + w.coins, 0) };
}

/** Probabilité qu'une ligne donnée affiche trois fois `symbol` : p(s)³ (cases indépendantes). */
export function slotLineChance(settings: CasinoSettings, symbol: SlotSymbol): number {
  const total = SLOT_SYMBOLS.reduce((sum, s) => sum + settings.symbols[s].weight, 0);
  return (settings.symbols[symbol].weight / total) ** 3;
}

/** Part des mises que `symbol` rend en moyenne : lignes × chance par ligne × gain. */
export const slotSymbolShare = (settings: CasinoSettings, symbol: SlotSymbol) =>
  SLOT_LINES.length * slotLineChance(settings, symbol) * settings.symbols[symbol].payout;

/**
 * Part des mises rendue en moyenne sur un grand nombre de parties (0,97 = 97 %) : l'espérance
 * s'ajoute symbole par symbole et ligne par ligne, même si les lignes partagent des cases. Ne
 * dépend pas de la mise.
 */
export const slotReturnRate = (settings: CasinoSettings): number =>
  SLOT_SYMBOLS.reduce((sum, s) => sum + slotSymbolShare(settings, s), 0);

/** Lot proposé au joueur : sans condition, ou sa condition remplie (ex. sa région débloquée). */
export function isPrizeUnlocked(
  ctx: GameContext,
  prize: CasinoPrize,
  progress: PlayerProgress,
): boolean {
  return !prize.unlock || isUnlocked(ctx, prize.unlock, progress);
}

/** Prix en Poké Dollars de `quantity` jetons. */
export const coinsPrice = (settings: CasinoSettings, quantity: number) =>
  quantity * settings.coinPrice;

/**
 * Pokémon d'un lot du casino : tiré comme un Pokémon sauvage de l'espèce et du niveau du lot
 * (nature, IV, sexe, chromatique avec le Charme Chroma `charm`).
 */
export function casinoPokemon(
  ctx: GameContext,
  reward: { speciesId: number; level: number },
  seed: number,
  charm = 1,
): PokemonInstance {
  return generatePokemon(ctx, createRng(seed), reward.speciesId, reward.level, {
    shinyProbability: shinyProbability(ctx, { charm }),
  });
}
