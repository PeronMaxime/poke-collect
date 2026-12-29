/**
 * Sprite d'un Pokémon de zone selon l'avancement du Pokédex (voir `zonePokemonState`).
 */
import { PokemonSprite } from '../../components/ui';
import type { ZonePokemonState } from './zoneDex';

/** Ombre tant que le Pokémon n'a pas été vu, gris tant qu'il n'est pas capturé, puis en couleur. */
export function ZonePokemonSprite({
  speciesId,
  formId,
  state,
  size,
  alt,
}: {
  speciesId: number;
  formId?: number | null;
  state: ZonePokemonState;
  size: number;
  alt?: string;
}) {
  return (
    <PokemonSprite
      speciesId={speciesId}
      formId={formId}
      size={size}
      shiny={state === 'shiny'}
      silhouette={state === 'unseen'}
      className={state === 'seen' ? 'opacity-50 grayscale' : ''}
      alt={alt}
    />
  );
}
