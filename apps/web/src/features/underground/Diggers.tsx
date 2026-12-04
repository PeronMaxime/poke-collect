/**
 * Les Pokémon d'une fouille, à la file et tournés vers la droite, le premier de l'équipe devant ;
 * pendant la fouille, ils avancent au pas comme une équipe en expédition (`trail-walker`, arrêté
 * si le joueur réduit les animations).
 */
import type { PokemonDto } from '@poke/shared';
import { PokemonSprite } from '../../components/ui';

/** Pokémon d'une fouille ; `walking` : fouille en cours (au pas), sinon immobiles. */
export function Diggers({
  members,
  size,
  walking,
  className = '',
}: {
  members: readonly PokemonDto[];
  /** Taille de chaque sprite (px). */
  size: number;
  walking: boolean;
  className?: string;
}) {
  return (
    <span className={`flex flex-row-reverse ${className}`}>
      {members.map((p, i) => (
        <span
          key={p.id}
          className={walking ? 'trail-walker' : undefined}
          style={{ marginInline: -size / 8, animationDelay: `${-i * 0.15}s` }}
        >
          <PokemonSprite
            speciesId={p.speciesId}
            formId={p.formId}
            shiny={p.isShiny}
            size={size}
            className="-scale-x-100"
          />
        </span>
      ))}
    </span>
  );
}
