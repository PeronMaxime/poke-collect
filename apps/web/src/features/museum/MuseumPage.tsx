/**
 * Onglet du Musée : une salle par page, choisie avec les flèches ou sur le plan du Musée (pancarte
 * en bas à gauche de la salle) ; une page
 * de plus de 12 objets a plusieurs alcôves (cercles de piédestaux). Dans chaque alcôve, les objets
 * sont sur un cercle qu'on fait tourner, et celui de devant s'expose depuis sa plaque (pour
 * toujours). Une page remplie donne un bonus permanent d'argent gagné en combat.
 */
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { museumMoneyBonus, museumPages } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import {
  depositMuseumItem,
  refreshAfterMuseumDeposit,
  useClaimedRewards,
  useItemQuantities,
  useMuseum,
} from '../../lib/queries';
import { errorText, itemName } from '../../lib/labels';
import { Notice, SMALL_BUTTON } from '../buildings/BuildingParts';
import { FloorSignsArt, FloorSignsControls, useFloorSigns } from './FloorSigns';
import { BRASS_BUTTON, RoomSign } from './MuseumSign';
import type { SignModel } from './MuseumSign';
import { MuseumScene } from './MuseumScene';
import { pageAlcoves } from './roomGeometry';
import { useMuseumCarousel } from './useMuseumCarousel';

/** Aucune page remplie. */
const NO_PAGES: ReadonlySet<string> = new Set();
/** Page et alcôve affichées ; changer de page ramène à sa première alcôve. */
function useMuseumPlace(pageCount: number, onMove: () => void) {
  const [place, setPlace] = useState({ page: 0, alcove: 0 });
  // Une page retirée dans l'admin ramène à la dernière.
  const page = Math.max(0, Math.min(place.page, pageCount - 1));
  return {
    page,
    alcove: place.alcove,
    openPage: (index: number) => {
      onMove();
      setPlace({ page: index, alcove: 0 });
    },
    // Les flèches font le tour des pages.
    go: (delta: number) => {
      onMove();
      setPlace({ page: (page + delta + pageCount) % pageCount, alcove: 0 });
    },
    openAlcove: (index: number) => {
      onMove();
      setPlace({ page, alcove: index });
    },
  };
}

/** État de l'onglet : pages, page et alcôve affichées, objets exposés, dépôt (confirmé pour le dernier). */
function useMuseumPage(ctx: GameContext) {
  const queryClient = useQueryClient();
  const museum = useMuseum();
  const held = useItemQuantities();
  const pages = museumPages(ctx).filter((p) => p.itemIds.length > 0);
  // Dernier exemplaire du sac : un premier clic demande confirmation, le second dépose.
  const [confirming, setConfirming] = useState<string | null>(null);
  const place = useMuseumPlace(pages.length, () => setConfirming(null));
  const deposit = useMutation({
    mutationFn: (itemId: string) => depositMuseumItem(itemId),
    onSuccess: (data) => refreshAfterMuseumDeposit(queryClient, data.completedPage !== null),
    onSettled: () => setConfirming(null),
  });

  const page = pages[place.page];
  const alcoves = pageAlcoves(page?.itemIds ?? []);
  const acquired = useClaimedRewards().museumPages ?? NO_PAGES;
  const sign: SignModel = {
    pages,
    pageIndex: place.page,
    alcoves,
    alcoveIndex: Math.min(place.alcove, Math.max(alcoves.length - 1, 0)),
    deposited: new Set(museum.data?.depositedItemIds),
    acquired,
    totalBonus: museumMoneyBonus(ctx, acquired),
    go: place.go,
    openPage: place.openPage,
    openAlcove: place.openAlcove,
  };
  const onDeposit = (itemId: string) => {
    if (held(itemId) === 1 && confirming !== itemId) setConfirming(itemId);
    else deposit.mutate(itemId);
  };

  return {
    ctx,
    museum,
    held,
    page,
    sign,
    deposit,
    confirming,
    cancelConfirm: () => setConfirming(null),
    onDeposit,
  };
}

/** Ce qu'affichent les pièces de `MuseumPage`. */
type MuseumModel = ReturnType<typeof useMuseumPage>;

/** Musée : chaque objet du jeu exposé une fois sur son piédestal, une salle par catégorie. */
export function MuseumPage({ ctx }: { ctx: GameContext }) {
  const m = useMuseumPage(ctx);
  const { page, sign, museum, deposit } = m;
  return (
    <div className="space-y-3">
      <h2 className="sr-only">Musée</h2>
      {deposit.error && <Notice tone="bad">{errorText(deposit.error)}</Notice>}
      {museum.isPending ? (
        <p className="text-slate-500">Chargement…</p>
      ) : page ? (
        <MuseumRoomView key={`${page.category}-${sign.alcoveIndex}`} m={m} />
      ) : (
        <p className="text-slate-500">Le Musée n’expose encore aucun objet.</p>
      )}
    </div>
  );
}

/** La salle d'une page : son alcôve affichée, le panneau au mur, la plaque de devant au sol. */
function MuseumRoomView({ m }: { m: MuseumModel }) {
  const { sign } = m;
  const itemIds = sign.alcoves[sign.alcoveIndex]!;
  const carousel = useMuseumCarousel(itemIds.length);
  const floorSigns = useFloorSigns();
  const frontId = itemIds[carousel.front]!;
  const turn = (direction: number) => {
    m.cancelConfirm();
    carousel.turn(direction);
  };
  const scene = {
    ...carousel,
    bringToFront: (index: number) => {
      m.cancelConfirm();
      carousel.bringToFront(index);
    },
  };
  return (
    <section className="space-y-3" aria-label={`Salle ${m.page!.title}`}>
      <MuseumScene
        ctx={m.ctx}
        itemIds={itemIds}
        deposited={sign.deposited}
        carousel={scene}
        floor={(layout) => <FloorSignsArt layout={layout} sign={sign} state={floorSigns} />}
      >
        {(layout) => (
          <>
            <RoomSign sign={sign} />
            <div className="pointer-events-none absolute inset-x-0 bottom-[max(4px,1.4cqw)] flex items-center justify-center gap-[max(6px,1.7cqw)] px-2 *:pointer-events-auto">
              <TurnButton direction={1} onTurn={turn} />
              <FrontPlacard m={m} itemId={frontId} />
              <TurnButton direction={-1} onTurn={turn} />
            </div>
            <FloorSignsControls layout={layout} sign={sign} state={floorSigns} />
          </>
        )}
      </MuseumScene>
    </section>
  );
}

/** Bouton qui fait tourner le cercle d'un cran (+1 : vers la gauche). */
function TurnButton({
  direction,
  onTurn,
}: {
  direction: number;
  onTurn: (direction: number) => void;
}) {
  const label = direction > 0 ? 'Tourner vers la gauche' : 'Tourner vers la droite';
  return (
    <button
      type="button"
      className={`${BRASS_BUTTON} size-[max(36px,5.4cqw)]`}
      aria-label={label}
      title={label}
      onClick={() => onTurn(direction)}
    >
      <svg
        aria-hidden="true"
        width="60%"
        height="60%"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="square"
        className={direction > 0 ? '' : '-scale-x-100'}
      >
        <path d="M20 12a8 8 0 1 1-3-6.2" />
        <path d="M17 2v4h-4" />
      </svg>
    </button>
  );
}

/** Plaque de l'objet de devant : nom, puis exposé, ou stock du sac et bouton pour l'exposer. */
function FrontPlacard({ m, itemId }: { m: MuseumModel; itemId: string }) {
  const { ctx, held, deposit, confirming, onDeposit } = m;
  const { deposited } = m.sign;
  const shown = deposited.has(itemId);
  const stock = held(itemId);
  const name = itemName(ctx, itemId);
  return (
    <div
      className={`flex min-h-[max(64px,9cqw)] w-[max(170px,31cqw)] min-w-0 flex-col items-center justify-center gap-[max(3px,0.6cqw)] border-[3px] bg-[#3a2516] px-[max(6px,1.2cqw)] py-[max(4px,0.9cqw)] text-center text-[#f6e7c1] shadow-[0_0_0_3px_#3a2516,0_6px_0_rgba(0,0,0,.3)] ${
        shown ? 'border-[#c9a24a]' : 'border-[#6b4a2e]'
      }`}
      aria-live="polite"
    >
      <span className="max-w-full truncate font-pixel text-[max(11px,1.45cqw)] leading-snug">
        {name}
      </span>
      {shown ? (
        <span className="font-pixel text-[max(9px,1.05cqw)] text-[#f0d58a]">EXPOSÉ</span>
      ) : (
        <>
          <span className="text-[max(11px,1.35cqw)] text-[#e0c27a]">Dans ton sac : {stock}</span>
          {stock > 0 && (
            <button
              type="button"
              className={`btn-primary w-[85%] ${SMALL_BUTTON}`}
              disabled={deposit.isPending}
              title={`Exposer ${name} au Musée (il quitte le sac pour toujours)`}
              onClick={() => onDeposit(itemId)}
            >
              {confirming === itemId ? 'Le dernier ?' : 'Déposer'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
