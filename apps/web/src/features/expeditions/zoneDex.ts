/**
 * Ce que le joueur a vu et capturé, et l'aspect qu'en prennent les Pokémon d'une zone : le même
 * sur la carte de la zone et dans l'aperçu du départ.
 */
import { usePokedex, usePokedexForms } from '../../lib/queries';

/** Pokédex du joueur, pour colorer les Pokémon d'une zone. */
export interface ZoneDex {
  seen: ReadonlySet<number>;
  caught: ReadonlySet<number>;
  /** Formes (régionales, Méga…) capturées : distinctes de l'espèce de base. */
  caughtForms: ReadonlySet<number>;
  /** Espèces et formes dont la version shiny est capturée : affichées en shiny, avec un halo. */
  caughtShiny: ReadonlySet<number>;
  caughtShinyForms: ReadonlySet<number>;
}

/** Pokédex du joueur, sous la forme qu'attendent les zones ; vide pendant le chargement. */
export function useZoneDex(): ZoneDex {
  const pokedex = usePokedex();
  const pokedexForms = usePokedexForms();
  const seen = new Set(pokedex.data?.filter((d) => d.seen).map((d) => d.speciesId));
  const caught = new Set(pokedex.data?.filter((d) => d.caught).map((d) => d.speciesId));
  const caughtForms = new Set(pokedexForms.data?.map((f) => f.formId));
  const caughtShiny = new Set(pokedex.data?.filter((d) => d.caughtShiny).map((d) => d.speciesId));
  const caughtShinyForms = new Set(
    pokedexForms.data?.filter((f) => f.caughtShiny).map((f) => f.formId),
  );
  return { seen, caught, caughtForms, caughtShiny, caughtShinyForms };
}

/**
 * Aspect d'un Pokémon : `unseen` en ombre et sans nom, `seen` en gris, `caught` en couleur,
 * `shiny` en chromatique.
 */
export type ZonePokemonState = 'unseen' | 'seen' | 'caught' | 'shiny';

/**
 * Aspect d'un Pokémon d'une zone. Une forme se capture à part de son espèce, mais se reconnaît
 * dès que l'espèce a été vue.
 */
export function zonePokemonState(
  dex: ZoneDex,
  { speciesId, formId }: { speciesId: number; formId?: number | null },
): ZonePokemonState {
  const has = (species: ReadonlySet<number>, forms: ReadonlySet<number>) =>
    formId != null ? forms.has(formId) : species.has(speciesId);
  if (has(dex.caughtShiny, dex.caughtShinyForms)) return 'shiny';
  if (has(dex.caught, dex.caughtForms)) return 'caught';
  return dex.seen.has(speciesId) ? 'seen' : 'unseen';
}

/**
 * Aspect d'un fuyard ou d'une rencontre spéciale : le jeu annonce son nom, il n'est donc jamais
 * en ombre ; et il ne se croise pas en chromatique dans la zone.
 */
export function announcedPokemonState(
  dex: ZoneDex,
  pokemon: { speciesId: number; formId?: number | null },
): ZonePokemonState {
  const state = zonePokemonState(dex, pokemon);
  return state === 'shiny' || state === 'caught' ? 'caught' : 'seen';
}
