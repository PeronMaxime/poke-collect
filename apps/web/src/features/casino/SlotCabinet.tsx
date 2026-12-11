/**
 * Dessin de la machine à sous, façon borne d'arcade : fronton lumineux, écran (les neuf cases,
 * les flèches des lignes jouées et le tracé des lignes gagnantes), afficheur, levier sur le côté
 * pour jouer, et mises en boutons ronds sur le repose-main.
 */
import { useEffect, useState } from 'react';
import { SLOT_LINES } from '@poke/game-core';
import type { GameContext, SlotLineId } from '@poke/game-core';
import { formatCoins } from '../../lib/labels';
import { SlotSymbolIcon } from './SlotSymbolIcon';
import type { SlotMachineModel } from './useSlotMachine';

/** Nom de chaque ligne (texte des flèches). */
const LINE_LABELS: Record<SlotLineId, string> = {
  top: 'ligne du haut',
  middle: 'ligne du milieu',
  bottom: 'ligne du bas',
  'diagonal-down': 'diagonale descendante',
  'diagonal-up': 'diagonale montante',
};

/** Sens de chaque flèche : vers la droite, ou en diagonale depuis le coin de départ. */
const ARROW_ROTATION: Record<SlotLineId, number> = {
  top: 0,
  middle: 0,
  bottom: 0,
  'diagonal-down': 45,
  'diagonal-up': -45,
};

/** Couleur de chaque bouton de mise, dans l'ordre des mises (six au plus). */
const BET_COLORS = [
  'bg-red-500',
  'bg-sky-500',
  'bg-emerald-500',
  'bg-amber-500',
  'bg-fuchsia-500',
  'bg-orange-500',
];

/** Temps pendant lequel le levier reste baissé après avoir été tiré (ms). */
const LEVER_DOWN_MS = 450;

/** Centre d'une case dans le repère 0-300 du tracé des lignes. */
const center = (index: number) => 50 + index * 100;

/** La borne complète ; `canPlay` = assez de jetons pour la mise choisie. */
export function SlotCabinet({
  ctx,
  m,
  canPlay,
}: {
  ctx: GameContext;
  m: SlotMachineModel;
  canPlay: boolean;
}) {
  const winning = new Set(m.shown?.wins.map((w) => w.line) ?? []);
  return (
    // Seule (table des gains dessous), la borne est décalée vers la droite d'environ la moitié de
    // la place du levier : c'est le corps de la machine qui paraît centré, le levier frôle le bord.
    <div className="relative w-full max-w-[26.5rem] translate-x-3.5 pr-8 sm:translate-x-5 sm:pr-10 @min-[50rem]:translate-x-0">
      <div className="rounded-b-lg rounded-t-[2rem] border-4 border-ink bg-gradient-to-b from-red-600 via-red-700 to-red-900 p-2.5 shadow-[4px_4px_0_var(--win-shadow)] sm:p-3">
        <Marquee />
        <div className="mt-2.5 rounded-xl border-4 border-ink bg-slate-900 p-1.5 shadow-[inset_0_0_12px_rgb(0_0_0/0.8)]">
          <SlotScreen ctx={ctx} m={m} winning={winning} />
        </div>
        <Display m={m} canPlay={canPlay} />
      </div>
      <BetPanel m={m} />
      <div className="mx-6 flex h-10 items-center justify-center rounded-b-lg border-4 border-t-0 border-ink bg-red-900">
        <span className="h-4 w-10 rounded-sm border-2 border-ink bg-slate-800" aria-hidden />
      </div>
      <Lever disabled={m.spinning || !canPlay} onPull={m.spin} />
    </div>
  );
}

/** Fronton : guirlande de lampes qui clignotent en alternance et enseigne « JACKPOT ». */
function Marquee() {
  return (
    <div
      aria-hidden
      className="rounded-t-[1.4rem] rounded-b-md border-4 border-ink bg-[#1b1530] px-3 pb-2 pt-1.5 text-center"
    >
      <div className="flex justify-between px-1">
        {Array.from({ length: 9 }, (_, i) => (
          <span
            key={i}
            className="size-2 rounded-full bg-yellow-300 shadow-[0_0_6px_#fde047] motion-safe:animate-blink"
            style={{ animationDelay: i % 2 ? '0.5s' : '0s' }}
          />
        ))}
      </div>
      <p className="pixel-label mt-1 text-lg text-[#f8d030] [text-shadow:2px_2px_0_#b91c1c] sm:text-xl">
        Jackpot
      </p>
    </div>
  );
}

/** Écran : flèches des lignes jouées à gauche (diagonales dans les coins), puis les neuf cases. */
function SlotScreen({
  ctx,
  m,
  winning,
}: {
  ctx: GameContext;
  m: SlotMachineModel;
  winning: ReadonlySet<SlotLineId>;
}) {
  return (
    <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-center gap-x-1">
      <LineArrow line="diagonal-down" winning={winning} />
      <span />
      <div className="flex flex-col gap-1.5 self-stretch">
        {(['top', 'middle', 'bottom'] as const).map((line) => (
          <div key={line} className="grid flex-1 place-items-center">
            <LineArrow line={line} winning={winning} />
          </div>
        ))}
      </div>
      <Reels ctx={ctx} m={m} winning={winning} />
      <LineArrow line="diagonal-up" winning={winning} />
      <span />
    </div>
  );
}

/** Les neuf cases, et le tracé des lignes gagnantes une fois les rouleaux arrêtés. */
function Reels({
  ctx,
  m,
  winning,
}: {
  ctx: GameContext;
  m: SlotMachineModel;
  winning: ReadonlySet<SlotLineId>;
}) {
  const winningLines = SLOT_LINES.filter((l) => winning.has(l.id));
  const winningCells = new Set(
    winningLines.flatMap((l) => l.cells.map(([row, col]) => `${row}:${col}`)),
  );
  return (
    <div className="relative grid grid-cols-3 gap-1.5" aria-live="polite" aria-busy={m.spinning}>
      {m.grid.flatMap((row, r) =>
        row.map((symbol, c) => (
          <div
            key={`${r}:${c}`}
            className={`grid aspect-square place-items-center overflow-hidden rounded-md border-2 bg-gradient-to-b from-white via-slate-50 to-slate-300 ${
              winningCells.has(`${r}:${c}`)
                ? 'border-amber-400 ring-4 ring-amber-300'
                : 'border-slate-500'
            } ${m.spinning ? 'blur-[0.5px]' : ''}`}
          >
            <SlotSymbolIcon ctx={ctx} symbol={symbol} size={56} />
          </div>
        )),
      )}
      {winningLines.length > 0 && (
        <svg
          viewBox="0 0 300 300"
          preserveAspectRatio="none"
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full"
        >
          {winningLines.map((l) => {
            const [first, , last] = l.cells;
            // Prolongée de 40 au-delà des cases extrêmes, dans le sens de la ligne.
            const dy = Math.sign(last[0] - first[0]) * 40;
            return (
              <line
                key={l.id}
                x1={center(first[1]) - 40}
                y1={center(first[0]) - dy}
                x2={center(last[1]) + 40}
                y2={center(last[0]) + dy}
                stroke="#f59e0b"
                strokeWidth={6}
                strokeLinecap="round"
                opacity={0.85}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}

/** Flèche d'une ligne jouée, sur l'écran ; elle s'allume quand la ligne gagne. */
function LineArrow({ line, winning }: { line: SlotLineId; winning: ReadonlySet<SlotLineId> }) {
  const lit = winning.has(line);
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label={LINE_LABELS[line]}
      className={`size-4 justify-self-center transition ${
        lit ? 'scale-125 text-yellow-300 drop-shadow-[0_0_4px_#fde047]' : 'text-amber-200/70'
      }`}
      style={{ rotate: `${ARROW_ROTATION[line]}deg` }}
    >
      <path d="M2 6.5h7V3l5 5-5 5V9.5H2z" fill="currentColor" />
    </svg>
  );
}

/** Texte de l'afficheur, et s'il clignote. */
function displayText(m: SlotMachineModel, canPlay: boolean): { text: string; blink?: boolean } {
  if (m.spinning) return { text: 'Ça tourne…', blink: true };
  if (m.error) return { text: 'Erreur' };
  if (m.shown) {
    const { won, wins } = m.shown;
    if (won === 0) return { text: 'Perdu…' };
    const jackpot = wins.some((w) => w.symbol === 'seven');
    return {
      text: `${jackpot ? 'Jackpot ! ' : 'Gagné '}+${won.toLocaleString('fr-FR')}`,
      blink: jackpot,
    };
  }
  if (!canPlay) return { text: 'Pas assez de jetons' };
  return { text: 'Tire le levier !' };
}

/** Afficheur sous l'écran : état de la partie et gain, en lettres lumineuses. */
function Display({ m, canPlay }: { m: SlotMachineModel; canPlay: boolean }) {
  const { text, blink } = displayText(m, canPlay);
  const won = (m.shown?.won ?? 0) > 0 && !m.spinning;
  return (
    <p
      className={`mt-2 truncate rounded-md border-2 border-ink bg-black px-3 py-1.5 text-center font-mono text-sm font-bold uppercase tracking-widest ${
        won
          ? 'text-emerald-300 [text-shadow:0_0_6px_#34d399]'
          : 'text-amber-300 [text-shadow:0_0_6px_#fbbf24]'
      } ${blink ? 'motion-safe:animate-blink' : ''}`}
    >
      {text}
    </p>
  );
}

/** Repose-main incliné : une mise par bouton rond, celui de la mise choisie enfoncé et allumé. */
function BetPanel({ m }: { m: SlotMachineModel }) {
  return (
    <div className="-mx-1.5 [perspective:500px] sm:-mx-3">
      <div
        role="group"
        aria-label="Mise"
        className="flex origin-top items-center justify-center gap-2.5 rounded-b-2xl border-4 border-t-0 border-ink bg-gradient-to-b from-slate-600 to-slate-800 px-3 pb-4 pt-3 [transform:rotateX(24deg)] sm:gap-4 sm:px-4"
      >
        <span className="pixel-label text-[10px] text-slate-300">Mise</span>
        {m.bets.map((b, i) => {
          const selected = b === m.bet;
          return (
            <button
              key={b}
              type="button"
              aria-pressed={selected}
              aria-label={`Miser ${formatCoins(b)}`}
              disabled={m.spinning}
              onClick={() => m.setBet(b)}
              className={`grid size-11 shrink-0 place-items-center rounded-full sm:size-12 border-4 border-ink font-black text-white transition [text-shadow:1px_1px_0_rgb(0_0_0/0.5)] disabled:cursor-not-allowed ${
                BET_COLORS[i % BET_COLORS.length]
              } ${
                selected
                  ? 'translate-y-[3px] shadow-[0_2px_0_var(--ink),0_0_16px_4px_#fde047] brightness-125'
                  : 'shadow-[0_5px_0_var(--ink)] brightness-90 hover:brightness-100 active:translate-y-[3px] active:shadow-[0_2px_0_var(--ink)]'
              }`}
            >
              {b}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Levier sur le flanc droit : tiré, il bascule vers le joueur puis remonte, et lance la partie.
 * Grisé quand on ne peut pas jouer (rouleaux qui tournent, pas assez de jetons).
 */
function Lever({ disabled, onPull }: { disabled: boolean; onPull: () => void }) {
  const [pulled, setPulled] = useState(false);
  useEffect(() => {
    if (!pulled) return;
    const timer = setTimeout(() => setPulled(false), LEVER_DOWN_MS);
    return () => clearTimeout(timer);
  }, [pulled]);
  return (
    <button
      type="button"
      aria-label="Tirer le levier pour jouer"
      title={disabled ? undefined : 'Tirer le levier'}
      disabled={disabled}
      onClick={() => {
        setPulled(true);
        onPull();
      }}
      className="group absolute right-0 top-[30%] flex w-8 cursor-grab flex-col items-center disabled:cursor-not-allowed sm:w-10"
    >
      <span
        className="flex flex-col items-center transition-transform duration-200 ease-out motion-reduce:transition-none"
        style={{
          transformOrigin: 'bottom center',
          transform: pulled ? 'perspective(260px) rotateX(-160deg)' : 'none',
        }}
      >
        <span
          className={`size-8 rounded-full border-4 border-ink bg-[radial-gradient(circle_at_35%_35%,#fca5a5,#dc2626_55%,#7f1d1d)] transition group-hover:brightness-110 ${
            disabled ? 'grayscale-[70%] opacity-70' : ''
          }`}
        />
        <span className="-mt-0.5 h-20 w-2.5 border-x-2 border-ink bg-gradient-to-r from-slate-200 via-slate-400 to-slate-600" />
      </span>
      <span className="h-7 w-full rounded-r-lg border-4 border-l-0 border-ink bg-slate-700" />
    </button>
  );
}
