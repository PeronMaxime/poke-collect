/**
 * Onglet du Musée, en deux vues (la vue choisie retenue dans le navigateur) :
 * - la salle : une salle par page, choisie avec les flèches ou sur le plan du Musée ; une page de
 *   plus de 12 objets a plusieurs alcôves (cercles de piédestaux). Dans chaque alcôve, les objets
 *   sont sur un cercle qu'on fait tourner, et celui de devant s'expose depuis sa plaque (pour
 *   toujours). Sur ordinateur, panneau, plaque et pancartes sont dans la salle ; sur téléphone, ils
 *   passent au-dessus et au-dessous, et la salle se recadre sur l'estrade ;
 * - la vitrine : tous les objets de la page en grille (`MuseumShowcase`).
 * Une page remplie donne un bonus permanent d'argent gagné en combat.
 * La salle est masquée pour l'instant (`SHOWN_VIEWS`) : son style ne colle pas au reste du jeu ;
 * elle reviendra peut-être avec la refonte graphique, son code reste en place.
 */
import type { ReactNode } from 'react';
import type { GameContext } from '@poke/game-core';
import { ViewTabs } from '../../components/ui';
import type { ViewTab } from '../../components/ui';
import { errorText, itemName } from '../../lib/labels';
import { useNarrow } from '../../lib/narrow';
import { Notice } from '../buildings/BuildingParts';
import { DepositButton } from './DepositButton';
import { FloorSignsArt, FloorSignsControls, useFloorSigns } from './FloorSigns';
import { MuseumNavBar } from './MuseumNavBar';
import { MuseumScene } from './MuseumScene';
import { MuseumShowcase } from './MuseumShowcase';
import { BRASS_BUTTON, RoomSign } from './MuseumSign';
import { useMuseumCarousel } from './useMuseumCarousel';
import { useMuseumPage, useMuseumView } from './useMuseumPage';
import type { MuseumModel, MuseumView } from './useMuseumPage';

/** Nom de chaque vue dans ses onglets. */
const VIEW_LABELS: Record<MuseumView, string> = { room: 'Salle', showcase: 'Vitrine' };

/**
 * Vues proposées, la première par défaut. La salle est masquée en attendant la refonte graphique
 * du jeu : la rouvrir = remettre `'room'` dans cette liste. Avec une seule vue, pas d'onglets.
 */
const SHOWN_VIEWS: readonly MuseumView[] = ['showcase'];

const VIEWS: readonly ViewTab<MuseumView>[] = SHOWN_VIEWS.map((id) => ({
  id,
  label: VIEW_LABELS[id],
}));

/** Musée : chaque objet du jeu exposé une fois sur son piédestal, une salle par catégorie. */
export function MuseumPage({ ctx }: { ctx: GameContext }) {
  const m = useMuseumPage(ctx);
  const [storedView, setView] = useMuseumView();
  const view = SHOWN_VIEWS.includes(storedView) ? storedView : SHOWN_VIEWS[0]!;
  const { page, sign, museum, deposit } = m;
  let content: ReactNode;
  if (museum.isPending) content = <p className="text-slate-500">Chargement…</p>;
  else if (!page) content = <p className="text-slate-500">Le Musée n’expose encore aucun objet.</p>;
  else if (view === 'showcase') content = <MuseumShowcase m={m} page={page} />;
  else content = <MuseumRoomView key={`${page.category}-${sign.alcoveIndex}`} m={m} />;
  return (
    <div className="space-y-3">
      <h2 className="sr-only">Musée</h2>
      {VIEWS.length > 1 && <ViewTabs tabs={VIEWS} selected={view} onSelect={setView} />}
      {deposit.error && <Notice tone="bad">{errorText(deposit.error)}</Notice>}
      {content}
    </div>
  );
}

/**
 * La salle d'une page : son alcôve affichée, le panneau, la plaque de devant et les pancartes ;
 * dans la salle sur ordinateur, autour d'elle sur téléphone (`useNarrow`).
 */
function MuseumRoomView({ m }: { m: MuseumModel }) {
  const { sign } = m;
  const narrow = useNarrow();
  const itemIds = sign.alcoves[sign.alcoveIndex]!;
  const carousel = useMuseumCarousel(itemIds.length);
  const floorSigns = useFloorSigns();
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
  const placard = (
    <div
      className={
        narrow
          ? 'flex items-center justify-center gap-[max(6px,1.7cqw)]'
          : 'pointer-events-none absolute inset-x-0 bottom-[max(4px,1.4cqw)] flex items-center justify-center gap-[max(6px,1.7cqw)] px-2 *:pointer-events-auto'
      }
    >
      <TurnButton direction={1} onTurn={turn} />
      <FrontPlacard m={m} itemId={itemIds[carousel.front]!} />
      <TurnButton direction={-1} onTurn={turn} />
    </div>
  );
  const label = `Salle ${m.page!.title}`;

  if (narrow) {
    return (
      <section className="space-y-3" aria-label={label}>
        <RoomSign sign={sign} docked />
        <MuseumNavBar sign={sign} withAlcoves />
        <MuseumScene
          ctx={m.ctx}
          itemIds={itemIds}
          deposited={sign.deposited}
          carousel={scene}
          compact
        />
        <div className="@container">{placard}</div>
      </section>
    );
  }
  return (
    <section className="space-y-3" aria-label={label}>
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
            {placard}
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
  const shown = m.sign.deposited.has(itemId);
  const stock = m.held(itemId);
  const name = itemName(m.ctx, itemId);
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
          {stock > 0 && <DepositButton m={m} itemId={itemId} name={name} className="w-[85%]" />}
        </>
      )}
    </div>
  );
}
