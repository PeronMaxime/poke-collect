import type { EncounterResult } from './run';

/** Décompte d'un résultat d'expédition, enregistré avec lui pour les statistiques. */

/** Rencontres, captures et chromatiques croisés mais repartis d'une expédition. */
export interface ExpeditionTally {
  encounters: number;
  /** Captures, transférées au retour comprises. */
  captured: number;
  /** Chromatiques croisés mais pas capturés (fuite, ignorés, plus de Ball…). */
  missedShinies: number;
}

/** Décompte des rencontres d'une expédition (Fiche Dresseur, télémétrie). */
export function expeditionTally(
  encounters: readonly Pick<EncounterResult, 'outcome' | 'isShiny'>[],
): ExpeditionTally {
  let captured = 0;
  let missedShinies = 0;
  for (const e of encounters) {
    if (e.outcome === 'captured') captured += 1;
    else if (e.isShiny) missedShinies += 1;
  }
  return { encounters: encounters.length, captured, missedShinies };
}
