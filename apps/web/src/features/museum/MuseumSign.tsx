/**
 * Panneau accroché en haut du mur de la salle : titre de la page, flèches vers la page voisine,
 * objets exposés de la page, barre d'avancée et bonus de la page (toute la page, alcôves comprises) ;
 * plan du Musée (liste des pages), ouvert depuis sa pancarte (`FloorSigns.tsx`).
 */
import { useEffect, useRef } from 'react';
import { museumPageProgress } from '@poke/game-core';
import type { MuseumPageView } from '@poke/game-core';

/** Bouton de laiton (flèches du panneau, rotation du cercle) ; la taille se donne à l'usage. */
export const BRASS_BUTTON =
  'grid shrink-0 place-items-center border-[3px] border-[#3a2516] bg-[#c9a24a] font-pixel text-[max(16px,2.3cqw)] text-[#3a2516] shadow-[inset_0_-4px_0_#8f6b22,inset_0_3px_0_#f0d58a] hover:bg-[#e0bb5c] disabled:opacity-50';

/** « 2 % », « 2,5 % ». */
const percent = (value: number) => `${value.toLocaleString('fr-FR')} %`;

/** Ce que le panneau montre et ce qu'il permet de faire. */
export interface SignModel {
  pages: MuseumPageView[];
  /** Rang de la page affichée (0 = première) et de son alcôve. */
  pageIndex: number;
  alcoves: string[][];
  alcoveIndex: number;
  deposited: ReadonlySet<string>;
  acquired: ReadonlySet<string>;
  /** Bonus de toutes les pages acquises, en fraction (0,1 = +10 %). */
  totalBonus: number;
  go: (delta: number) => void;
  openPage: (index: number) => void;
  openAlcove: (index: number) => void;
}

/** Panneau de la salle, ses flèches de part et d'autre. */
export function RoomSign({ sign }: { sign: SignModel }) {
  const { pages, pageIndex, deposited, acquired, totalBonus, go } = sign;
  const page = pages[pageIndex]!;
  const { deposited: count, total, complete } = museumPageProgress(page, deposited);
  const won = acquired.has(page.category);
  const bonus =
    page.moneyPercent > 0 &&
    `${won ? 'Bonus acquis' : 'Page remplie'} : +${percent(page.moneyPercent)} d’argent en combat`;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[max(4px,3.9cqw)] flex items-center justify-center gap-[max(6px,1.25cqw)] px-2 *:pointer-events-auto">
      <PageArrow direction={-1} disabled={pages.length < 2} onGo={go} />
      <div className="w-[max(220px,64cqw)] min-w-0">
        <div
          className="border-[3px] border-[#c9a24a] bg-[#3a2516] px-[max(6px,1.6cqw)] py-[max(4px,0.8cqw)] text-center text-[#f6e7c1] shadow-[0_0_0_3px_#3a2516,0_6px_0_rgba(0,0,0,.25)]"
          title={
            totalBonus > 0
              ? `Bonus du Musée : +${percent(Math.round(totalBonus * 1000) / 10)} d’argent gagné en combat`
              : undefined
          }
        >
          <p className="font-pixel text-[max(12px,2.1cqw)] leading-tight tracking-wide text-balance break-words">
            {page.title}
          </p>
          <p className="mt-[max(2px,0.5cqw)] font-pixel text-[max(8px,1cqw)] text-[#e0c27a]">
            Page {pageIndex + 1} / {pages.length} · {count} / {total} exposés
          </p>
          <div className="mx-auto mt-[max(3px,0.6cqw)] h-[max(6px,0.9cqw)] w-[90%] border-2 border-[#1b1208] bg-[#6b4a2e]">
            <div
              className={`h-full ${complete ? 'bg-[#2e8b57]' : 'bg-[#c9a24a]'}`}
              style={{ width: `${total ? (count / total) * 100 : 0}%` }}
            />
          </div>
          {bonus && (
            <p
              className={`mt-[max(2px,0.5cqw)] text-[max(10px,1.2cqw)] ${won ? 'font-semibold text-[#8fe0a8]' : 'text-[#e0c27a]'}`}
            >
              {bonus}
            </p>
          )}
        </div>
      </div>
      <PageArrow direction={1} disabled={pages.length < 2} onGo={go} />
    </div>
  );
}

/** Flèche vers la page précédente (-1) ou suivante (+1). */
function PageArrow({
  direction,
  disabled,
  onGo,
}: {
  direction: number;
  disabled: boolean;
  onGo: (delta: number) => void;
}) {
  const label = direction < 0 ? 'Page précédente' : 'Page suivante';
  return (
    <button
      type="button"
      className={`${BRASS_BUTTON} size-[max(32px,4.8cqw)]`}
      disabled={disabled}
      onClick={() => onGo(direction)}
      aria-label={label}
      title={label}
    >
      {/* Chevron dessiné plutôt qu'un caractère : la police pixel le décale dans le bouton. */}
      <svg
        aria-hidden="true"
        width="50%"
        height="50%"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="square"
        className={direction < 0 ? '-scale-x-100' : ''}
      >
        <path d="M8 4l8 8-8 8" />
      </svg>
    </button>
  );
}

/**
 * Plan du Musée, ouvert au-dessus de sa pancarte : chaque page avec son avancée et son bonus ; un
 * clic y mène. Se ferme avec Échap ou un clic ailleurs.
 */
export function MuseumPlan({ sign, onClose }: { sign: SignModel; onClose: () => void }) {
  const { pages, pageIndex, deposited, acquired, openPage } = sign;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [onClose]);
  return (
    <div
      ref={ref}
      className="absolute bottom-full left-0 z-20 mb-[max(6px,1cqw)] max-h-[max(200px,34cqw)] w-[max(230px,42cqw)] overflow-y-auto border-[3px] border-[#c9a24a] bg-[#2a1a0e] p-1 text-left shadow-[0_0_0_3px_#3a2516,0_8px_0_rgba(0,0,0,.3)]"
      // Le plan ne fait pas tourner le cercle qu'il recouvre.
      onPointerDown={(e) => e.stopPropagation()}
    >
      <p className="px-2 pt-1 pb-1.5 font-pixel text-[max(9px,1.05cqw)] text-[#e0c27a]">
        Plan du Musée
      </p>
      <ul>
        {pages.map((page, i) => {
          const { deposited: count, total, complete } = museumPageProgress(page, deposited);
          const won = acquired.has(page.category);
          return (
            <li key={page.category}>
              <button
                type="button"
                className={`flex w-full items-center gap-2 px-2 py-[max(4px,0.6cqw)] text-[max(11px,1.3cqw)] hover:bg-[#4a301c] ${i === pageIndex ? 'bg-[#4a301c] text-[#f0d58a]' : 'text-[#f6e7c1]'}`}
                aria-current={i === pageIndex ? 'page' : undefined}
                onClick={() => {
                  openPage(i);
                  onClose();
                }}
              >
                <span className="min-w-0 flex-1 truncate text-left">{page.title}</span>
                <span className={complete ? 'text-[#8fe0a8]' : 'text-[#e0c27a]'}>
                  {count} / {total}
                </span>
                {page.moneyPercent > 0 && (
                  <span
                    className={`w-[4.5em] text-right ${won ? 'font-semibold text-[#8fe0a8]' : 'text-[#a08a64]'}`}
                    title={won ? 'Bonus acquis' : 'Bonus quand la page est remplie'}
                  >
                    {won && '✓ '}+{percent(page.moneyPercent)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
