/**
 * Machine à sous côté jeu : la mise choisie, la partie demandée au serveur, et l'animation des
 * rouleaux qui tournent puis s'arrêtent un à un sur la grille tirée par le serveur.
 */
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import { SLOT_SYMBOLS } from '@poke/content';
import type { SlotSymbol } from '@poke/content';
import type { GameContext } from '@poke/game-core';
import type { CasinoResponse, SpinResponse } from '@poke/shared';
import { keys, spinSlotMachine } from '../../lib/queries';

/** Grille affichée avant la première partie. */
const IDLE_GRID: SlotSymbol[][] = [
  ['big-mushroom', 'berry', 'great-ball'],
  ['seven', 'seven', 'seven'],
  ['great-ball', 'big-nugget', 'berry'],
];

/** Durée minimale de rotation avant l'arrêt du premier rouleau, puis écart entre deux arrêts (ms). */
const FIRST_STOP_MS = 650;
const STOP_GAP_MS = 380;
/** Changement d'image d'un rouleau qui tourne (ms). */
const TICK_MS = 70;

/** Symbole au hasard, pour l'image d'un rouleau qui tourne (sans effet sur la partie). */
const randomSymbol = () => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)]!;

/** Grille où les rouleaux d'indice `< stopped` montrent `target`, les autres un symbole au hasard. */
const spinningGrid = (target: SlotSymbol[][] | null, stopped: number) =>
  [0, 1, 2].map((row) =>
    [0, 1, 2].map((col) => (target && col < stopped ? target[row]![col]! : randomSymbol())),
  );

/** État de la machine : mise, grille affichée, partie en cours et son résultat une fois arrêtée. */
export function useSlotMachine({ ctx, coins }: { ctx: GameContext; coins: number }) {
  const queryClient = useQueryClient();
  const reduced = useReducedMotion();
  const bets = ctx.balance.casino.bets;
  const [bet, setBet] = useState(bets[0] ?? 1);
  const [grid, setGrid] = useState(IDLE_GRID);
  const [spinning, setSpinning] = useState(false);
  /** Résultat de la partie en cours (ou de la dernière), connu avant l'arrêt des rouleaux. */
  const [target, setTarget] = useState<SpinResponse | null>(null);
  /** Résultat montré une fois les rouleaux arrêtés. */
  const shown = spinning ? null : target;
  /** Jetons affichés pendant la rotation (mise retirée, gain pas encore montré). */
  const pendingCoins = !spinning ? null : target ? target.coins - target.won : coins - bet;
  const startedAt = useRef(0);

  const play = useMutation({
    mutationFn: (amount: number) => spinSlotMachine(amount),
    onSuccess: (res) => {
      // Le solde est enregistré tout de suite ; l'affichage attend l'arrêt des rouleaux.
      queryClient.setQueryData<CasinoResponse>(keys.casino, (old) =>
        old ? { ...old, coins: res.coins } : old,
      );
      setTarget(res);
    },
    onError: () => setSpinning(false),
  });

  // Rouleaux qui tournent tant que le résultat n'est pas là, puis arrêts un à un.
  useEffect(() => {
    if (!spinning) return;
    let stopped = 0;
    const tick = setInterval(() => setGrid(spinningGrid(target?.grid ?? null, stopped)), TICK_MS);
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (target) {
      const elapsed = Date.now() - startedAt.current;
      for (let col = 0; col < 3; col++) {
        const delay = reduced ? 0 : Math.max(0, FIRST_STOP_MS + col * STOP_GAP_MS - elapsed);
        timers.push(
          setTimeout(() => {
            stopped = col + 1;
            setGrid(spinningGrid(target.grid, stopped));
            if (col < 2) return;
            clearInterval(tick);
            setSpinning(false);
          }, delay),
        );
      }
    }
    return () => {
      clearInterval(tick);
      timers.forEach(clearTimeout);
    };
  }, [spinning, target, reduced]);

  function spin() {
    if (spinning || coins < bet) return;
    startedAt.current = Date.now();
    setTarget(null);
    setSpinning(true);
    play.mutate(bet);
  }

  return { bets, bet, setBet, grid, spinning, shown, pendingCoins, spin, error: play.error };
}

export type SlotMachineModel = ReturnType<typeof useSlotMachine>;
