/**
 * Barre des souterrains : la fouille découpée en paliers, un par case, chacun sur la zone choisie
 * dans le parcours et sur son décor (`zoneScenes.ts`), que les Pokémon traversent au fil du temps.
 * `DigProgress` y montre où en sont les Pokémon d'une fouille en cours, sur son parcours. Ses cases
 * et leurs décors servent aussi à la fenêtre de départ (`DigShaft.tsx`).
 */
import type { CSSProperties, ReactNode } from 'react';
import type { PokemonDto } from '@poke/shared';
import type { UndergroundSettings, UndergroundTier } from '@poke/content';
import { digRoute, undergroundLevels, undergroundZones } from '@poke/game-core';
import type { GameContext, UndergroundZone } from '@poke/game-core';
import { formatDuration } from '../../lib/labels';
import { Diggers } from './Diggers';
import { minutesToPosition } from './durationScale';
import { zoneScene } from './zoneScenes';

/** Une case de la barre : une étape de la fouille et, si c'est un palier, ses zones au choix. */
export interface TrackCell {
  zone: UndergroundZone;
  /** Profondeur du décor (comptée parmi les étapes à zones). */
  depth: number;
  /** Zones du palier (vide : début de fouille sans zone, ou paliers atteints ensemble). */
  options: UndergroundTier[];
  /** Zone du parcours parmi `options`. */
  index: number;
}

/** Cases de la barre, d'après les étapes du parcours (`undergroundZones`). */
export function trackCells(
  settings: Pick<UndergroundSettings, 'tiers'>,
  zones: readonly UndergroundZone[],
): TrackCell[] {
  const levels = undergroundLevels(settings);
  let depth = 0;
  return zones.map((zone) => {
    const chosen = zone.tiers.length === 1 ? zone.tiers[0]! : undefined;
    const options = chosen ? (levels.find((l) => l.level === chosen.level)?.tiers ?? []) : [];
    const cell = { zone, depth, options, index: chosen ? options.indexOf(chosen) : -1 };
    if (zone.tiers.length > 0) depth++;
    return cell;
  });
}

/** Parcours complet après le choix d'une zone : elle remplace celle de son palier. */
export function withZone(
  settings: Pick<UndergroundSettings, 'tiers'>,
  route: readonly string[],
  tierId: string,
): string[] {
  const picked = settings.tiers.find((t) => t.id === tierId);
  return digRoute(settings, route).map((t) => (picked && t.level === picked.level ? picked : t).id);
}

/**
 * Décor d'une zone : celui de sa profondeur, teinté pour les autres zones de son palier (la
 * deuxième, la troisième…) afin de les distinguer ; le début de fouille sans zone reste uni.
 */
export function zoneBackground(depth: number, variant: number): CSSProperties {
  return {
    backgroundImage: zoneScene(depth),
    ...(variant > 0 && { filter: `hue-rotate(${variant * 110}deg) saturate(1.2)` }),
  };
}

/** Nom d'une étape : celui de ses zones (« Surface » pour le début de fouille sans zone). */
export function zoneName(zone: UndergroundZone): string {
  return zone.tiers.map((t) => t.name).join(' · ') || 'Surface';
}

/** Quand les Pokémon sont dans la zone : « jusqu'à 2 h », « 2 h à 10 h », « après 10 h ». */
export function zoneSpan(zones: readonly UndergroundZone[], index: number): string {
  const zone = zones[index]!;
  const first = index === 0;
  const last = index === zones.length - 1;
  if (first && last) return 'toute la fouille';
  if (first) return `jusqu’à ${formatDuration(zone.to)}`;
  if (last) return `après ${formatDuration(zone.from)}`;
  return `${formatDuration(zone.from)} à ${formatDuration(zone.to)}`;
}

/** Voile sur la partie de la barre au-delà de la position donnée (0 à 1). */
function BeyondMask({ position }: { position: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-y-0.5 right-0.5 rounded-r bg-white/55 dark:bg-black/55"
      style={{ width: `max(0px, calc(${(1 - position) * 100}% - 4px))` }}
    />
  );
}

/** Étiquette d'une zone sur son décor. */
function ZoneLabel({ name }: { name: string }) {
  return (
    <span className="pixel-label rounded-sm bg-black/55 px-1.5 py-0.5 text-[9px] leading-tight text-white uppercase sm:text-[10px]">
      {name}
    </span>
  );
}

/**
 * La barre seule : une case par étape, sur le décor de la zone du parcours et son nom en haut (place
 * pour les Pokémon). Les surcouches (voile, curseur, Pokémon) vont dans `children`.
 */
function ZoneTrack({ cells, children }: { cells: readonly TrackCell[]; children?: ReactNode }) {
  return (
    <>
      <div className="flex h-20 overflow-hidden rounded-md border-2 border-ink">
        {cells.map((cell) => (
          <div
            key={cell.zone.from}
            className="flex min-w-0 flex-1 items-start justify-center border-l-2 border-ink bg-track bg-cover bg-center px-1 pt-1.5 text-center [image-rendering:pixelated] first:border-l-0"
            style={
              cell.zone.tiers.length > 0
                ? zoneBackground(cell.depth, Math.max(0, cell.index))
                : undefined
            }
          >
            <ZoneLabel name={zoneName(cell.zone)} />
          </div>
        ))}
      </div>
      {children}
    </>
  );
}

/**
 * Avancement d'une fouille en cours : les Pokémon sur la barre de son parcours, à la zone où ils
 * creusent, le chemin parcouru en dessous, la fin de la fouille marquée et ce qui est au-delà
 * estompé.
 */
export function DigProgress({
  ctx,
  minutes,
  elapsed,
  members,
  descent,
  route,
}: {
  ctx: GameContext;
  /** Durée choisie au départ. */
  minutes: number;
  /** Minutes déjà creusées (bornées à la durée). */
  elapsed: number;
  members: readonly PokemonDto[];
  /** Vitesse de descente figée au départ (%, talents). */
  descent: number;
  /** Parcours choisi au départ. */
  route: readonly string[];
}) {
  const settings = ctx.balance.underground;
  const zones = undergroundZones(settings, descent, route);
  const here = minutesToPosition(zones, Math.min(elapsed, minutes));
  const end = minutesToPosition(zones, minutes);
  return (
    <div className="relative">
      <ZoneTrack cells={trackCells(settings, zones)}>
        <BeyondMask position={end} />
        <div
          className="pointer-events-none absolute bottom-0.5 left-0.5 h-1.5 rounded-bl bg-amber-400"
          style={{ width: `max(0px, calc(${here * 100}% - 2px))` }}
        />
        <div
          className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-ink"
          style={{ left: `${end * 100}%` }}
          title={`Fin de la fouille : ${formatDuration(minutes)}`}
        />
        <span
          className="pointer-events-none absolute bottom-2"
          style={{ left: `${here * 100}%`, transform: `translateX(-${here * 100}%)` }}
        >
          <Diggers members={members} size={44} walking={elapsed < minutes} className="px-1.5" />
        </span>
      </ZoneTrack>
    </div>
  );
}
