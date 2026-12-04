/**
 * Salle du Musée dessinée : la pièce en perspective, l'estrade ronde en pierre et le cercle de
 * piédestaux, chacun portant son objet (en couleur s'il est exposé, grisé sinon). Un seul SVG sur
 * toute la largeur de la colonne, dont la hauteur suit la place restante dans la fenêtre : le sol
 * remonte et le mur du fond rétrécit pour que la salle tienne sans défiler. Des boutons posés
 * par-dessus amènent un piédestal devant ; `floor` se dessine au sol devant eux et `children`
 * s'accroche à la salle (conteneur `@container` : tailles en `cqw`). Sur téléphone (`compact`), la
 * salle a sa hauteur la plus basse (le panneau n'est plus au mur) et les bords du décor sont coupés
 * pour agrandir l'estrade.
 */
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { GameContext } from '@poke/game-core';
import { itemIcon, itemName } from '../../lib/labels';
import { roomBackdrop } from './roomBackdrop';
import type { BackdropShape } from './roomBackdrop';
import {
  PEDESTAL_TOP,
  SCENE_HEIGHTS,
  SCENE_WIDTH,
  daisSlabs,
  pedestalShapes,
  ringSpots,
  roomLayout,
} from './roomGeometry';
import type { PedestalSpot, RoomLayout } from './roomGeometry';
import type { useMuseumCarousel } from './useMuseumCarousel';

/** Teintes de la pierre (piédestaux et estrade) et du laiton. */
const STONE = {
  front: '#a8a397',
  top: '#c2bfb6',
  side: '#76726a',
  joint: '#68655e',
  crack: '#54524c',
  daisTop: '#b5b1a7',
  daisSide: '#6d6a62',
  daisInner: '#9b968b',
  outline: '#3a2516',
  gold: '#c9a24a',
  plate: '#5a4632',
  ring: '#f0d58a',
} as const;

/** Taille du bouton d'un piédestal (objet compris), à l'échelle 1. */
const HIT = { width: 64, height: 120 };

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

/** Partie de la scène montrée, en unités : toute la largeur, ou recadrée sur l'estrade (×1,15). */
const FULL_VIEW = { x: 0, width: SCENE_WIDTH };
/** Le piédestal le plus à gauche (cercle tourné d'un quart) a son ombre vers x = 76. */
const COMPACT_VIEW = { x: 64, width: SCENE_WIDTH - 128 };

/** Marge laissée sous la salle, en pixels : le bas du cadre de l’onglet et un peu d’air. */
const BOTTOM_GAP = 36;

/**
 * Hauteur de la scène, en unités, pour qu'elle tienne dans la fenêtre sous ce qui la précède dans
 * la page ; recalculée quand la fenêtre, la colonne ou la page change de taille.
 */
function useFitHeight(ref: RefObject<HTMLDivElement | null>) {
  const [height, setHeight] = useState<number>(SCENE_HEIGHTS.max);
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el || el.clientWidth === 0) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const free = window.innerHeight - top - BOTTOM_GAP;
      const units = Math.floor((free * SCENE_WIDTH) / el.clientWidth);
      setHeight(Math.min(SCENE_HEIGHTS.max, Math.max(SCENE_HEIGHTS.min, units)));
    };
    fit();
    window.addEventListener('resize', fit);
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    if (ref.current) observer.observe(ref.current);
    return () => {
      window.removeEventListener('resize', fit);
      observer.disconnect();
    };
  }, [ref]);
  return height;
}

/**
 * Salle et cercle d'objets ; `carousel` : rotation du cercle (`useMuseumCarousel`). `floor` et
 * `children` sont placés sur toute la largeur de la scène : ils ne vont pas avec `compact`.
 */
export function MuseumScene({
  ctx,
  itemIds,
  deposited,
  carousel,
  compact = false,
  floor,
  children,
}: {
  ctx: GameContext;
  itemIds: readonly string[];
  deposited: ReadonlySet<string>;
  carousel: ReturnType<typeof useMuseumCarousel>;
  /** Téléphone : salle basse et recadrée, sans rien par-dessus. */
  compact?: boolean;
  /** Ce qui se dessine au sol devant les piédestaux (dans le SVG), selon la disposition. */
  floor?: (layout: RoomLayout) => ReactNode;
  /** Ce qui s'accroche par-dessus la salle (au-dessus des boutons des piédestaux). */
  children?: (layout: RoomLayout) => ReactNode;
}) {
  // useId donne « :r1: », que url(#…) ne lit pas : on ne garde que lettres et chiffres.
  const ids = `museum${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const box = useRef<HTMLDivElement>(null);
  const fitHeight = useFitHeight(box);
  const layout = roomLayout(compact ? SCENE_HEIGHTS.min : fitHeight);
  const view = compact ? COMPACT_VIEW : FULL_VIEW;
  const spots = ringSpots(layout.ring, itemIds.length, carousel.angle);
  const defs = { gray: `${ids}-gray`, glow: `${ids}-glow` };
  return (
    <div
      ref={box}
      className="@container relative cursor-grab touch-pan-y overflow-hidden border-2 border-[#3a2516] select-none active:cursor-grabbing"
      {...carousel.dragHandlers}
    >
      <svg
        viewBox={`${view.x} 0 ${view.width} ${layout.height}`}
        className="block h-auto w-full"
        aria-hidden="true"
      >
        <SceneDefs ids={ids} />
        <Backdrop layout={layout} ids={ids} />
        <Dais layout={layout} />
        {spots.map((spot) => {
          const id = itemIds[spot.index]!;
          return (
            <Pedestal
              key={id}
              spot={spot}
              icon={itemIcon(ctx, id)}
              shown={deposited.has(id)}
              front={spot.index === carousel.front}
              defs={defs}
            />
          );
        })}
        {floor?.(layout)}
      </svg>
      {spots.map((spot) => {
        const id = itemIds[spot.index]!;
        const name = itemName(ctx, id);
        return (
          <button
            key={id}
            type="button"
            className="absolute rounded focus-visible:outline-3 focus-visible:outline-[#f0d58a]"
            style={{
              left: pct(spot.x - (HIT.width / 2) * spot.scale - view.x, view.width),
              top: pct(spot.y - (HIT.height - 2) * spot.scale, layout.height),
              width: pct(HIT.width * spot.scale, view.width),
              height: pct(HIT.height * spot.scale, layout.height),
            }}
            aria-label={`${name}${deposited.has(id) ? ' (exposé)' : ''}`}
            aria-current={spot.index === carousel.front ? 'true' : undefined}
            title={name}
            onClick={() => carousel.bringToFront(spot.index)}
          />
        );
      })}
      {children?.(layout)}
    </div>
  );
}

/** Filtre gris des objets non exposés, halo des objets exposés, dégradés du décor. */
function SceneDefs({ ids }: { ids: string }) {
  return (
    <defs>
      <filter id={`${ids}-gray`}>
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="linear" slope="0.6" />
          <feFuncG type="linear" slope="0.6" />
          <feFuncB type="linear" slope="0.6" />
        </feComponentTransfer>
      </filter>
      <radialGradient id={`${ids}-glow`}>
        <stop offset="0" stopColor="#fff0b4" stopOpacity="0.9" />
        <stop offset="1" stopColor="#fff0b4" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`${ids}-floor`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#1e1108" stopOpacity="0.4" />
        <stop offset="0.45" stopColor="#1e1108" stopOpacity="0.05" />
        <stop offset="1" stopColor="#1e1108" stopOpacity="0.3" />
      </linearGradient>
      <linearGradient id={`${ids}-beam`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#fff4cf" stopOpacity="0.32" />
        <stop offset="1" stopColor="#fff4cf" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${ids}-pool`}>
        <stop offset="0" stopColor="#ffe9a8" stopOpacity="0.25" />
        <stop offset="1" stopColor="#ffe9a8" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

/** Décor de la salle (`roomBackdrop`), ses dégradés pris dans `SceneDefs`. */
function Backdrop({ layout, ids }: { layout: RoomLayout; ids: string }) {
  const paint = (fill: string) =>
    fill.startsWith('grad:') ? `url(#${ids}-${fill.slice(5)})` : fill;
  const draw = (shape: BackdropShape, key: number) => {
    switch (shape.kind) {
      case 'polygon':
        return <polygon key={key} points={shape.points} fill={paint(shape.fill)} />;
      case 'rect': {
        const { kind: _, fill, ...rest } = shape;
        return <rect key={key} {...rest} fill={paint(fill)} />;
      }
      case 'ellipse': {
        const { kind: _, fill, ...rest } = shape;
        return <ellipse key={key} {...rest} fill={paint(fill)} />;
      }
      case 'line': {
        const { kind: _, width, ...rest } = shape;
        return <line key={key} {...rest} strokeWidth={width} />;
      }
    }
  };
  return <g>{roomBackdrop(layout).map(draw)}</g>;
}

/** Estrade ronde en dalles de pierre, posée sur le parquet. */
function Dais({ layout }: { layout: RoomLayout }) {
  const { cx, cy, rx, ry } = layout.dais;
  const edge = 22;
  return (
    <g stroke={STONE.outline} strokeWidth="2">
      <ellipse
        cx={cx}
        cy={cy + edge + 6}
        rx={rx + 12}
        ry={ry + 10}
        fill="#1e1108"
        fillOpacity="0.35"
        stroke="none"
      />
      <ellipse cx={cx} cy={cy + edge} rx={rx} ry={ry} fill={STONE.daisSide} />
      <rect x={cx - rx} y={cy} width={2 * rx} height={edge} fill={STONE.daisSide} stroke="none" />
      <path d={`M${cx - rx} ${cy}v${edge}M${cx + rx} ${cy}v${edge}`} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={STONE.daisTop} />
      <ellipse
        cx={cx}
        cy={cy}
        rx={layout.ring.rx}
        ry={layout.ring.ry}
        fill="none"
        stroke={STONE.side}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx * 0.39}
        ry={ry * 0.39}
        fill={STONE.daisInner}
        stroke={STONE.side}
      />
      <ellipse
        cx={cx}
        cy={cy}
        rx={rx * 0.18}
        ry={ry * 0.18}
        fill="none"
        stroke={STONE.gold}
        strokeWidth="3"
      />
      <path d={daisSlabs(layout.dais, 0.39)} fill="none" stroke={STONE.side} />
    </g>
  );
}

/** Un piédestal de pierre à sa place sur le cercle, son objet posé dessus. */
function Pedestal({
  spot,
  icon,
  shown,
  front,
  defs,
}: {
  spot: PedestalSpot;
  icon: string;
  shown: boolean;
  front: boolean;
  defs: { gray: string; glow: string };
}) {
  const shape = pedestalShapes(spot.side);
  const face = { stroke: STONE.outline, strokeWidth: 2, strokeLinejoin: 'round' as const };
  return (
    <g
      transform={`translate(${spot.x.toFixed(1)} ${spot.y.toFixed(1)}) scale(${spot.scale.toFixed(3)})`}
    >
      <ellipse cx={6 - spot.side * 4} cy="-5" rx="42" ry="13" fill="#1e1108" fillOpacity="0.35" />
      {front && (
        <ellipse cx="0" cy="-4" rx="46" ry="16" fill="none" stroke={STONE.ring} strokeWidth="3" />
      )}
      {(['plinth', 'shaft'] as const).map((part) => (
        <g key={part} {...face}>
          <polygon points={shape[part].side} fill={STONE.side} />
          <polygon points={shape[part].front} fill={STONE.front} />
          {part === 'plinth' && <polygon points={shape[part].top} fill={STONE.top} />}
        </g>
      ))}
      <path d={shape.joints} fill="none" stroke={STONE.joint} strokeWidth="1.5" />
      <path d={shape.crack} fill="none" stroke={STONE.crack} strokeWidth="1.5" />
      <g {...face}>
        <polygon points={shape.capital.side} fill={STONE.side} />
        <polygon points={shape.capital.front} fill={STONE.front} />
        <polygon points={shape.capital.top} fill={STONE.top} />
      </g>
      <rect
        x={shape.plateX}
        y="-8"
        width="16"
        height="5"
        fill={shown ? STONE.gold : STONE.plate}
        stroke={STONE.outline}
        strokeWidth="1"
      />
      {shown && (
        <ellipse cx="0" cy={PEDESTAL_TOP - 24} rx="40" ry="35" fill={`url(#${defs.glow})`} />
      )}
      <image
        href={icon}
        x="-24"
        y={PEDESTAL_TOP - 44}
        width="48"
        height="48"
        style={{ imageRendering: 'pixelated' }}
        filter={shown ? undefined : `url(#${defs.gray})`}
        opacity={shown ? 1 : 0.55}
      />
    </g>
  );
}
