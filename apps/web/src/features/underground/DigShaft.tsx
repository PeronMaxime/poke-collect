/**
 * Parcours et durée d'une fouille, à la verticale (fenêtre de départ) : chaque étape est une bande
 * sur son décor, de la surface vers les profondeurs. Un palier à plusieurs zones y montre ses zones
 * (côte à côte, ou l'une sous l'autre sur téléphone) : en toucher une la met dans le parcours, et
 * le tunnel des Pokémon la rejoint. L'ascenseur, à droite, règle la durée : la cabine descend
 * aussi profond que dure la fouille (glisser dans la cage, flèches du clavier ou boutons). En face
 * de chaque étape (en dessous sur téléphone), ses trouvailles possibles.
 */
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode, RefObject } from 'react';
import type { UndergroundTier } from '@poke/content';
import { undergroundZones } from '@poke/game-core';
import type { GameContext, UndergroundZone } from '@poke/game-core';
import { formatDuration, unlockConditionText } from '../../lib/labels';
import { plural } from '../buildings/tileParts';
import { ItemChip } from './ItemChip';
import type { TrackCell } from './TierBar';
import { trackCells, withZone, zoneBackground, zoneName, zoneSpan } from './TierBar';
import { keyedMinutes, minutesToPosition, positionToMinutes, shaftTicks } from './durationScale';

/** Hauteur de l'entrée, au-dessus des étapes (px). */
const HEAD = 64;
/** Hauteur d'une étape (px) : la plus grande, et la plus petite quand la fenêtre manque de place. */
const BAND_MAX = 168;
const BAND_MIN = 112;
/** Hauteur d'une zone à choisir (px), côte à côte puis empilées (téléphone). */
const PILL = 58;
const ROW = 38;
/** Sur téléphone : place de l'étiquette du palier, puis pas d'une zone empilée à la suivante (px). */
const LABEL = 30;
const ROW_STEP = 44;
/** Sur téléphone : abscisses (% de l'arbre) du tunnel, qui longe le bord, et des zones empilées. */
const TUNNEL_X = 4;
const ROW_X = 9;
/** Marges sous l'arbre jusqu'au bas de l'écran (px) : fond de la fenêtre, son cadre et son bord. */
const BOTTOM_GAP = 44;
/** Place laissée à droite de l'arbre pour l'ascenseur (classes, largeur du tunnel). */
const SHAFT_SPACE = 'right-10 sm:right-24';

/** Écran étroit (téléphone, sous `sm`) : zones empilées, ascenseur aminci. */
const NARROW = '(max-width: 639px)';
const subscribeNarrow = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};
const useNarrow = () =>
  useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches);

/** Un point du tunnel : x en % de l'arbre, y en px. */
interface Point {
  x: number;
  y: number;
}

/** Place d'une étape dans l'arbre : sa bande (px) et l'entrée de sa zone du parcours. */
interface BandBox {
  top: number;
  height: number;
  /** Centre de la zone du parcours (ou de la bande sans zone à choisir). */
  center: Point;
  /** Demi-hauteur de cette zone (px) : le tunnel arrive au-dessus et repart en dessous. */
  half: number;
}

/** Zones à choisir dans une étape : un palier qui en a plusieurs, sinon aucune. */
const pickable = (cell: TrackCell) => (cell.options.length > 1 ? cell.options.length : 0);

/**
 * Place de chaque étape : de même hauteur `band` côte à côte, ou à la hauteur de ses zones
 * empilées sur téléphone (`narrow`).
 */
function bandBoxes(cells: readonly TrackCell[], band: number, narrow: boolean): BandBox[] {
  let top = HEAD;
  return cells.map((cell) => {
    const n = pickable(cell);
    const k = Math.max(0, cell.index);
    const box: BandBox = narrow
      ? {
          top,
          height: LABEL + Math.max(1, n) * ROW_STEP + 6,
          center: { x: ROW_X, y: top + LABEL + (n > 0 ? k : 0) * ROW_STEP + ROW / 2 },
          half: 0,
        }
      : {
          top,
          height: band,
          center: { x: n > 0 ? ((k + 0.5) / n) * 100 : 50, y: top + band / 2 + 8 },
          half: n > 0 ? PILL / 2 : 12,
        };
    top += box.height;
    return box;
  });
}

/** Profondeur (px depuis le haut des étapes) où se trouve la minute donnée de la fouille. */
function depthOf(zones: readonly UndergroundZone[], boxes: readonly BandBox[], minutes: number) {
  const p = minutesToPosition(zones, minutes) * boxes.length;
  const i = Math.min(boxes.length - 1, Math.floor(p));
  return boxes[i]!.top - HEAD + (p - i) * boxes[i]!.height;
}

/** Position sur l'échelle des étapes (0 à 1, chaque étape de même part) d'une profondeur (px). */
function scaleAt(boxes: readonly BandBox[], depth: number) {
  const y = depth + HEAD;
  const i = Math.max(
    0,
    boxes.findLastIndex((b) => b.top <= y),
  );
  const box = boxes[i]!;
  return (i + Math.min(1, Math.max(0, (y - box.top) / box.height))) / boxes.length;
}

/**
 * Hauteur des étapes pour que l'arbre tienne dans l'écran sous ce qui le précède dans la fenêtre
 * (entre `BAND_MIN` et `BAND_MAX`). Recalculée quand l'écran change de taille ou que le haut de la
 * fenêtre change. Sans effet sur téléphone, où les étapes suivent leurs zones empilées.
 */
function useFittedBand(ref: RefObject<HTMLDivElement | null>, count: number): number {
  const [band, setBand] = useState(BAND_MAX);
  useLayoutEffect(() => {
    const dialog = ref.current?.closest('[role="dialog"]');
    const fit = () => {
      const el = ref.current;
      if (!el || !dialog) return;
      // Haut de l'arbre dans la fenêtre, la fenêtre collée en haut de l'écran (marge de 16 px).
      const offset = el.getBoundingClientRect().top - dialog.getBoundingClientRect().top + 16;
      const free = (window.innerHeight - offset - BOTTOM_GAP - HEAD - 4) / count;
      setBand(Math.max(BAND_MIN, Math.min(BAND_MAX, Math.floor(free))));
    };
    fit();
    window.addEventListener('resize', fit);
    const observer = new ResizeObserver(fit);
    if (dialog?.firstElementChild) observer.observe(dialog.firstElementChild);
    return () => {
      window.removeEventListener('resize', fit);
      observer.disconnect();
    };
  }, [ref, count]);
  return band;
}

/** Tracé d'un tronçon du tunnel : courbe en S d'un point à un autre. */
function curve(a: Point, b: Point): string {
  const my = (a.y + b.y) / 2;
  return `M ${a.x} ${a.y} C ${a.x} ${my}, ${b.x} ${my}, ${b.x} ${b.y}`;
}

/**
 * Tronçons du tunnel, de l'entrée à la zone du parcours de chaque étape : en S d'une zone à la
 * suivante côte à côte ; sur téléphone, le long du bord gauche puis à l'horizontale jusqu'à la zone.
 */
function tunnelPaths(boxes: readonly BandBox[], narrow: boolean): string[] {
  const entrance = { x: 50, y: 50 };
  return boxes.map((box, i) => {
    const prev = boxes[i - 1];
    if (!narrow) {
      const from = prev ? { x: prev.center.x, y: prev.center.y + prev.half } : entrance;
      return curve(from, { x: box.center.x, y: box.center.y - box.half });
    }
    const { y } = box.center;
    const down = prev
      ? `M ${TUNNEL_X} ${prev.center.y} L ${TUNNEL_X} ${y}`
      : `${curve(entrance, { x: TUNNEL_X, y: HEAD + 12 })} L ${TUNNEL_X} ${y}`;
    return `${down} L ${ROW_X} ${y}`;
  });
}

/**
 * Le choix de la fouille : arbre des zones, ascenseur et trouvailles. `itemDetail` suit le nom de
 * chaque objet (chance) ; `digs` donne les coups de pioche de chaque étape (null : pas d'équipe) ;
 * `summary` (durée, coups de pioche) s'affiche en tête des trouvailles.
 */
export function DigShaft({
  ctx,
  openTierIds,
  minutes,
  onChange,
  descent,
  route,
  onRouteChange,
  digs,
  itemDetail,
  summary,
}: {
  ctx: GameContext;
  openTierIds: readonly string[];
  minutes: number;
  onChange: (minutes: number) => void;
  /** Vitesse de descente de l'équipe (%, talents) : chaque palier est atteint plus tôt. */
  descent: number;
  /** Parcours choisi : une zone par palier. */
  route: readonly string[];
  onRouteChange: (route: string[]) => void;
  /** Coups de pioche de chaque étape (même ordre que les étapes), null sans Pokémon choisi. */
  digs: readonly number[] | null;
  itemDetail: (tier: UndergroundTier, itemId: string) => ReactNode;
  summary: ReactNode;
}) {
  const settings = ctx.balance.underground;
  const zones = undergroundZones(settings, descent, route);
  const cells = trackCells(settings, zones);
  const open = new Set(openTierIds);
  const ref = useRef<HTMLDivElement>(null);
  const narrow = useNarrow();
  const band = useFittedBand(ref, cells.length);
  const boxes = bandBoxes(cells, band, narrow);
  const height = boxes.reduce((sum, b) => sum + b.height, HEAD);
  const onPick = (id: string) => onRouteChange(withZone(settings, route, id));
  return (
    <div
      className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:grid-cols-[minmax(0,1fr)_minmax(0,36rem)]"
      style={{ '--band': `${band}px` } as CSSProperties}
    >
      <div
        ref={ref}
        className="relative overflow-hidden rounded-md border-2 border-ink bg-well select-none"
        // La bordure (2 px de chaque côté) s'ajoute aux étapes.
        style={{ height: height + 4 }}
      >
        <div className="absolute inset-x-0 h-1.5 bg-[#5e3a1e]" style={{ top: HEAD - 6 }} />
        {cells.map((cell, i) => (
          <ZoneBand
            key={cell.zone.from}
            ctx={ctx}
            cell={cell}
            box={boxes[i]!}
            narrow={narrow}
            span={zoneSpan(zones, i)}
            open={open}
            onPick={onPick}
          />
        ))}
        <Tunnel
          paths={tunnelPaths(boxes, narrow)}
          reached={cells.map((c) => minutes > c.zone.from)}
          end={HEAD + depthOf(zones, boxes, minutes)}
          height={height}
        />
        <div
          className={`pointer-events-none absolute top-3 left-0 flex justify-center ${SHAFT_SPACE}`}
        >
          <span className="pixel-label tile rounded-md px-4 py-1.5 text-[9px] uppercase">
            Entrée
          </span>
        </div>
        <Elevator ctx={ctx} zones={zones} boxes={boxes} minutes={minutes} onChange={onChange} />
      </div>
      <div className="flex flex-col sm:pt-0.5">
        <div className="flex flex-col justify-center gap-1 pb-2 sm:h-16 sm:min-h-0 sm:shrink-0 sm:overflow-hidden sm:pb-0">
          <span className="pixel-label text-[10px] text-title uppercase">
            Trouvailles possibles
          </span>
          <span className="text-xs text-slate-500">
            {summary} · chance de trouver chaque objet au moins une fois
          </span>
        </div>
        <div className="flex flex-col gap-2 sm:gap-0">
          {cells.map((cell, i) => (
            <LootCard
              key={cell.zone.from}
              ctx={ctx}
              cell={cell}
              open={open}
              reached={minutes > cell.zone.from}
              digs={digs?.[i] ?? null}
              itemDetail={itemDetail}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Bande d'une étape : son décor (teinté selon la zone choisie), son palier et sa période, et ses
 * zones à choisir (les fermées grisées, avec leur condition).
 */
function ZoneBand({
  ctx,
  cell,
  box,
  narrow,
  span,
  open,
  onPick,
}: {
  ctx: GameContext;
  cell: TrackCell;
  box: BandBox;
  narrow: boolean;
  span: string;
  open: ReadonlySet<string>;
  onPick: (tierId: string) => void;
}) {
  const level = cell.zone.tiers[0]?.level;
  const n = pickable(cell);
  return (
    <div
      className="absolute inset-x-0 overflow-hidden border-t-2 border-ink"
      style={{ top: box.top, height: box.height }}
    >
      <div
        className="absolute inset-0 bg-track bg-cover bg-center [image-rendering:pixelated]"
        style={{
          ...(cell.zone.tiers.length > 0 && zoneBackground(cell.depth, Math.max(0, cell.index))),
          transition: 'filter 200ms ease-out',
        }}
      />
      {/* Centrée sur téléphone : le tunnel longe le bord gauche. */}
      <div
        className={`absolute top-1.5 left-2 z-10 flex items-center gap-1.5 ${narrow ? 'justify-center' : ''} ${SHAFT_SPACE}`}
      >
        <span className="pixel-label truncate rounded-sm bg-black/55 px-1.5 py-0.5 text-[9px] leading-tight text-white uppercase">
          {/* Sur téléphone, la zone choisie se lit dans la liste du palier, juste dessous. */}
          {level !== undefined ? `Palier ${level}` : ''}
          {(!narrow || n === 0) &&
            `${level !== undefined ? ' · ' : ''}${cell.options[cell.index]?.name ?? zoneName(cell.zone)}`}
        </span>
        <span className="shrink-0 rounded-sm bg-black/55 px-1.5 text-xs text-white">{span}</span>
      </div>
      <div className={`absolute inset-y-0 left-0 ${SHAFT_SPACE}`}>
        {cell.options.map(
          (tier, k) =>
            n > 0 && (
              <ZonePill
                key={tier.id}
                ctx={ctx}
                tier={tier}
                place={
                  narrow
                    ? {
                        left: `${ROW_X}%`,
                        top: LABEL + k * ROW_STEP,
                        width: `${98 - ROW_X}%`,
                        height: ROW,
                      }
                    : {
                        left: `${((k + 0.5) / n) * 100}%`,
                        top: box.center.y - box.top,
                        width: `calc(${100 / n}% - 8px)`,
                        maxWidth: 176,
                        height: PILL,
                        translate: '-50% -50%',
                      }
                }
                inline={narrow}
                selected={k === cell.index}
                locked={!open.has(tier.id) && k > 0}
                onPick={onPick}
              />
            ),
        )}
      </div>
    </div>
  );
}

/**
 * Une zone d'un palier à choisir : celle du parcours en jaune, une zone fermée en pointillés. Son
 * nom au-dessus du nombre d'objets, ou sur la même ligne (`inline`, zones empilées).
 */
function ZonePill({
  ctx,
  tier,
  place,
  inline,
  selected,
  locked,
  onPick,
}: {
  ctx: GameContext;
  tier: UndergroundTier;
  /** Position et taille dans la bande. */
  place: CSSProperties;
  inline: boolean;
  selected: boolean;
  locked: boolean;
  onPick: (tierId: string) => void;
}) {
  const condition = locked
    ? ((tier.unlock && unlockConditionText(ctx, tier.unlock)) ?? 'Bientôt')
    : null;
  const count = ctx.lootTable(tier.lootTableId)?.entries.length ?? 0;
  const tone = selected
    ? 'border-[3px] border-ink bg-selected text-slate-900 shadow-[inset_0_-3px_0_rgb(0_0_0/0.18),3px_3px_0_rgb(0_0_0/0.35)] dark:text-title'
    : locked
      ? 'cursor-not-allowed border-2 border-dashed border-white/55 bg-black/40 text-white/75'
      : 'cursor-pointer border-2 border-white/45 bg-black/60 text-white hover:bg-black/70';
  const layout = inline
    ? 'justify-between gap-1.5 px-2'
    : 'flex-col justify-center gap-0.5 px-2 py-1.5';
  return (
    <button
      type="button"
      disabled={locked}
      aria-pressed={selected}
      title={condition ? `${tier.name} : ${condition}` : tier.name}
      onClick={() => onPick(tier.id)}
      className={`absolute flex items-center rounded-md focus-visible:outline-2 focus-visible:outline-amber-400 ${layout} ${tone}`}
      style={place}
    >
      <span
        className={`pixel-label text-[9px] leading-snug uppercase ${inline ? 'truncate' : 'line-clamp-2 max-w-full text-center'}`}
      >
        {tier.name}
      </span>
      <span className={`truncate text-[11px] opacity-90 ${inline ? 'shrink-0' : 'max-w-full'}`}>
        {condition ? `🔒 ${condition}` : plural(count, 'objet')}
      </span>
    </button>
  );
}

/**
 * Tunnel des Pokémon (`tunnelPaths`) : plein jusqu'où va la fouille, en pointillés au-delà. Sous la
 * fin de la fouille (`end`, px), tout est voilé.
 */
function Tunnel({
  paths,
  reached,
  end,
  height,
}: {
  paths: readonly string[];
  /** Pour chaque tronçon : la fouille va jusqu'à son étape. */
  reached: readonly boolean[];
  end: number;
  height: number;
}) {
  return (
    <>
      <svg
        className={`pointer-events-none absolute top-0 left-0 h-full w-[calc(100%-2.5rem)] sm:w-[calc(100%-6rem)] ${SHAFT_SPACE}`}
        viewBox={`0 0 100 ${height}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {paths.map((d, i) => (
          <g key={i}>
            <path
              d={d}
              fill="none"
              stroke="var(--ink)"
              strokeWidth={14}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              opacity={reached[i] ? 1 : 0.5}
            />
            <path
              d={d}
              fill="none"
              stroke="#f8d878"
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={reached[i] ? undefined : '2 9'}
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>
      <div
        className={`pointer-events-none absolute bottom-0 left-0 bg-white/55 dark:bg-black/55 ${SHAFT_SPACE}`}
        style={{ top: end }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 h-1 bg-ink"
        style={{ top: Math.min(end - 2, height - 4) }}
      />
    </>
  );
}

/**
 * Ascenseur : la cabine descend dans la cage jusqu'à la durée choisie. Glisser dans la cage ou la
 * toucher règle la durée (au pas d'un coup de pioche ou à l'entrée d'une étape) ; la cage est un
 * curseur vertical au clavier, et deux boutons montent ou descendent d'un pas. Aminci sur
 * téléphone : les boutons dans la tête de l'ascenseur, sans graduations (la cabine dit la durée,
 * chaque palier sa période).
 */
function Elevator({
  ctx,
  zones,
  boxes,
  minutes,
  onChange,
}: {
  ctx: GameContext;
  zones: readonly UndergroundZone[];
  boxes: readonly BandBox[];
  minutes: number;
  onChange: (minutes: number) => void;
}) {
  const settings = ctx.balance.underground;
  const step = Math.max(1, Math.round(settings.digMinutes));
  const bounds = { min: settings.minMinutes, max: settings.maxMinutes };
  const dragging = useRef(false);
  const last = boxes[boxes.length - 1]!;
  const depth = last.top + last.height - HEAD;
  const fromPointer = (e: PointerEvent<HTMLDivElement>) => {
    const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
    onChange(positionToMinutes(zones, scaleAt(boxes, y), step, bounds));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const next = keyedMinutes(e.key, minutes, zones, step, bounds);
    if (next === null) return;
    e.preventDefault();
    onChange(next);
  };
  const stepLabel = formatDuration(step);
  return (
    <>
      <div className="absolute top-1 right-0.5 flex h-[60px] w-9 items-center justify-center rounded-t-md border-[3px] border-b-0 border-ink bg-track sm:right-10 sm:w-14">
        <div className="flex size-7 items-center justify-center rounded-full border-4 border-[#f8d878] bg-ink max-sm:hidden">
          <div className="size-1.5 bg-[#f8d878]" />
        </div>
      </div>
      <div className="absolute top-1.5 right-1 flex flex-col gap-1">
        <ShaftButton
          up
          label={`Remonter de ${stepLabel}`}
          onClick={() => onChange(Math.max(bounds.min, minutes - step))}
        />
        <ShaftButton
          label={`Descendre de ${stepLabel}`}
          onClick={() => onChange(Math.min(bounds.max, minutes + step))}
        />
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-orientation="vertical"
        aria-label="Durée de la fouille"
        aria-valuemin={bounds.min}
        aria-valuemax={bounds.max}
        aria-valuenow={minutes}
        aria-valuetext={formatDuration(minutes)}
        title="Fais glisser la cabine pour choisir la durée"
        className="absolute right-0.5 bottom-0 w-9 cursor-ns-resize touch-none border-x-[3px] border-ink bg-[rgb(10_14_26/0.6)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber-400 sm:right-10 sm:w-14"
        style={{ top: HEAD }}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragging.current = true;
          fromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && fromPointer(e)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <Cabin position={depthOf(zones, boxes, minutes) / depth} minutes={minutes} />
      </div>
      <div
        className="pointer-events-none absolute right-0 bottom-0 w-10 max-sm:hidden"
        style={{ top: HEAD }}
      >
        {shaftTicks(zones, bounds).map((t) => {
          const at = depthOf(zones, boxes, t.minutes) / depth;
          return (
            <div
              key={t.minutes}
              className="absolute left-0 flex -translate-y-1/2 items-center gap-0.5"
              style={{ top: `${at * 100}%`, ...(at >= 1 && { translate: '0 -100%' }) }}
            >
              <span className={`h-0.5 bg-ink ${t.major ? 'w-2' : 'w-1'}`} />
              <span
                className={`rounded-sm bg-black/55 px-0.5 text-[10px] leading-tight whitespace-nowrap text-white ${t.major ? 'font-bold' : ''}`}
              >
                {formatDuration(t.minutes)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}

/** Cabine de l'ascenseur et son câble, à la profondeur de la durée choisie (0 à 1). */
function Cabin({ position, minutes }: { position: number; minutes: number }) {
  // Centrée sur la profondeur, sans sortir de la cage (hauteur de la cabine : 48 px).
  const top = `clamp(0px, calc(${position * 100}% - 24px), calc(100% - 48px))`;
  return (
    <>
      <span className="pointer-events-none absolute inset-y-0 left-0.5 w-0.5 bg-[#8c8c98] sm:left-1" />
      <span className="pointer-events-none absolute inset-y-0 right-0.5 w-0.5 bg-[#8c8c98] sm:right-1" />
      <span
        className="pointer-events-none absolute left-1/2 w-0.5 -translate-x-1/2 bg-[#f8d878]"
        style={{ top: -8, height: `calc(${top} + 8px)` }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 flex h-12 sm:inset-x-0.5 flex-col items-center gap-0.5 rounded border-[3px] border-ink bg-win pt-0.5 shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)]"
        style={{ top }}
      >
        <div className="flex gap-0.5">
          <span className="h-[18px] w-2 border-2 border-ink bg-[#48a8e8] sm:w-[13px]" />
          <span className="h-[18px] w-2 border-2 border-ink bg-[#48a8e8] sm:w-[13px]" />
        </div>
        <span className="text-[10px] leading-none font-bold whitespace-nowrap sm:text-[11px]">
          {formatDuration(minutes)}
        </span>
      </div>
    </>
  );
}

/** Bouton de l'ascenseur : monter (blanc) ou descendre (bleu) d'un pas. */
function ShaftButton({
  up = false,
  label,
  onClick,
}: {
  up?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`flex h-[26px] w-8 cursor-pointer items-center justify-center rounded-md border-2 border-ink shadow-[inset_0_-3px_0_rgb(0_0_0/0.18)] ${up ? 'bg-win' : 'bg-[#48a8e8] text-[#10203a]'}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={up ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
      </svg>
    </button>
  );
}

/**
 * Trouvailles d'une étape, en face de sa bande : la zone du parcours sur son décor, les coups de
 * pioche qui y seront donnés et chaque objet avec sa chance. Estompée si la fouille n'y arrive pas.
 */
function LootCard({
  ctx,
  cell,
  open,
  reached,
  digs,
  itemDetail,
}: {
  ctx: GameContext;
  cell: TrackCell;
  open: ReadonlySet<string>;
  reached: boolean;
  digs: number | null;
  itemDetail: (tier: UndergroundTier, itemId: string) => ReactNode;
}) {
  const tiers = cell.zone.tiers;
  const note = !reached ? 'Pas atteint' : digs !== null ? plural(digs, 'coup') : null;
  return (
    <div className={`sm:h-(--band) sm:min-h-0 sm:shrink-0 sm:py-1 ${reached ? '' : 'opacity-50'}`}>
      <div className="tile flex h-full flex-col overflow-hidden">
        <div
          className="flex h-8 shrink-0 items-center justify-between gap-2 border-b-[3px] border-ink bg-track bg-cover bg-center px-2 [image-rendering:pixelated]"
          style={tiers.length > 0 ? zoneBackground(cell.depth, Math.max(0, cell.index)) : undefined}
        >
          <span className="pixel-label truncate rounded-sm bg-black/55 px-1.5 text-[9px] text-white uppercase">
            {zoneName(cell.zone)}
          </span>
          {note && (
            <span className="shrink-0 rounded-sm bg-black/55 px-1.5 text-xs font-semibold text-white">
              {note}
            </span>
          )}
        </div>
        <div className="max-h-48 min-h-0 flex-1 overflow-y-auto p-1.5 sm:max-h-none">
          {tiers.length === 0 && (
            <p className="text-center text-xs text-slate-500">Rien à trouver</p>
          )}
          {tiers.map((tier) => {
            const entries = ctx.lootTable(tier.lootTableId)?.entries ?? [];
            if (!open.has(tier.id))
              return (
                <p key={tier.id} className="text-xs text-slate-500">
                  🔒 {(tier.unlock && unlockConditionText(ctx, tier.unlock)) ?? 'Bientôt'}
                </p>
              );
            return (
              <ul key={tier.id} className="grid grid-cols-2 gap-1 xl:grid-cols-3 [&>li]:min-w-0">
                {entries.length === 0 && (
                  <li className="col-span-full text-center text-xs text-slate-500 italic">
                    Bientôt de nouveaux objets
                  </li>
                )}
                {entries.map((e) => (
                  <ItemChip key={e.itemId} ctx={ctx} itemId={e.itemId}>
                    {itemDetail(tier, e.itemId)}
                  </ItemChip>
                ))}
              </ul>
            );
          })}
        </div>
      </div>
    </div>
  );
}
