import type { GameContext } from './context';

/** Taille du monde ouvert aux joueurs, pour présenter le jeu. */
export interface WorldSummary {
  /** Noms des régions activées, dans l'ordre du jeu. */
  regions: string[];
  /** Espèces activées de leurs Pokédex, chacune comptée une fois. */
  species: number;
}

/**
 * Résume un contenu jouable (`playableContent`) : ce qu'un visiteur trouvera en s'inscrivant.
 * Suit le contenu publié, donc une région ajoutée se compte d'elle-même.
 */
export function worldSummary(ctx: GameContext): WorldSummary {
  const regions = [...ctx.content.regions].sort((a, b) => a.order - b.order);
  const species = new Set(
    regions.flatMap((r) => r.speciesIds).filter((id) => ctx.species(id)?.enabled),
  );
  return { regions: regions.map((r) => r.name), species: species.size };
}
