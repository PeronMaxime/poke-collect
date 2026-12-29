import type { CSSProperties } from 'react';
import type { Zone } from '@poke/content';
import type { GameContext } from '@poke/game-core';

/** Damier discret du sol des combats, façon tuiles d'herbe. */
export const CHECKER: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, rgb(0 0 0 / 0.06) 25%, transparent 25%, transparent 75%, rgb(0 0 0 / 0.06) 75%), linear-gradient(45deg, rgb(0 0 0 / 0.06) 25%, transparent 25%, transparent 75%, rgb(0 0 0 / 0.06) 75%)',
  backgroundSize: '16px 16px',
  backgroundPosition: '0 0, 8px 8px',
};

/** Étiquette posée sur un bandeau de zone (nom, PE requise…). */
export const BANNER_LABEL =
  'rounded border-2 border-ink bg-win px-2 py-1 font-pixel text-[10px] leading-normal';

/** Espèces et formes rencontrées dans une zone, sans doublon (espèces activées seulement). */
export function zoneSpecies(ctx: GameContext, zone: Zone) {
  return [
    ...new Map(
      zone.encounters
        .filter((e) => ctx.species(e.speciesId)?.enabled)
        .map((e) => [`${e.speciesId}:${e.formId ?? ''}`, e] as const),
    ).values(),
  ];
}
