/**
 * Chemin d'une expédition en cours : un décor en pixel art selon l'habitat de la zone, qui défile
 * vers la gauche (deux plans, le lointain plus lent), et l'équipe qui marche dessus vers la droite,
 * le premier Pokémon en tête. Les paysages sont dans `common/trailScenes.ts`.
 */
import type { PokemonDto } from '@poke/shared';
import { PokemonSprite } from '../../components/ui';
import { habitatScene, sceneUrls } from '../common/trailScenes';

/** Un Pokémon en marche : de quoi l'afficher. */
type TrailMember = Pick<PokemonDto, 'id' | 'speciesId' | 'formId' | 'isShiny'>;

/** Chemin animé d'une expédition en cours (voir l'en-tête du fichier). */
export function ExpeditionTrail({
  habitat,
  team,
  done,
}: {
  /** Habitat de la zone ; inconnu ou absent (quête) : une route. */
  habitat: string | null | undefined;
  /** Équipe dans l'ordre : le premier marche en tête. */
  team: readonly TrailMember[];
  /** Expédition terminée : tout s'arrête. */
  done: boolean;
}) {
  const scene = habitatScene(habitat);
  const { far, near } = sceneUrls(scene);
  return (
    <div
      className="trail relative mt-3 h-[100px] overflow-hidden rounded-md border-2 border-ink dark:brightness-[.88]"
      data-scene={scene}
      data-paused={done ? '' : undefined}
      role="img"
      aria-label={done ? 'L’équipe a fini son expédition' : 'L’équipe en route'}
    >
      <div className="trail-layer trail-far" style={{ backgroundImage: far }} />
      <div className="trail-layer trail-near" style={{ backgroundImage: near }} />
      <TrailTeam team={team} />
    </div>
  );
}

/**
 * L'équipe qui marche au bas d'un paysage (`.trail`), en ligne vers la droite : le premier devant,
 * à droite. Sert aussi à l'écran-titre de l'accueil.
 */
export function TrailTeam({ team }: { team: readonly TrailMember[] }) {
  return (
    <div className="absolute inset-x-0 bottom-1.5 flex flex-row-reverse justify-center">
      {team.map((p, i) => (
        <div key={p.id} className="relative -mx-2.5 sm:-mx-1">
          <span className="trail-shadow absolute bottom-0.5 left-1/2 h-1.5 w-8 -translate-x-1/2 rounded-[50%]" />
          <div className="trail-walker" style={{ animationDelay: `${-i * 0.15}s` }}>
            <PokemonSprite
              speciesId={p.speciesId}
              formId={p.formId}
              shiny={p.isShiny}
              size={64}
              className="-scale-x-100"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
