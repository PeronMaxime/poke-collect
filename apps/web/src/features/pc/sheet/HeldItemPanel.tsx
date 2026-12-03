/**
 * Bloc « Objet tenu » de la fiche d'un Pokémon du PC : la carte de l'objet en cours, comme en haut
 * de la fenêtre des objets tenus (`HeldItemDialog`), avec un seul bouton qui ouvre cette fenêtre.
 */
import { useState } from 'react';
import type { GameContext } from '@poke/game-core';
import type { PokemonDto } from '@poke/shared';
import { SheetSection } from '../../common/dialogParts';
import { useOwnedHeldItems } from '../../common/heldItems';
import { HeldItemDialog, HeldItemSummary } from './HeldItemDialog';

/**
 * Bloc « Objet tenu » ; le bouton dit ce que la fenêtre permettra : donner un objet, ou changer
 * (améliorer, retirer) celui qu'il tient. Rien tant que le Pokémon ne tient rien et que le joueur n'a
 * aucun objet qu'il peut tenir (objets de son type, Plaques pour Arceus seul).
 */
export function HeldItemPanel({ ctx, pokemon: p }: { ctx: GameContext; pokemon: PokemonDto }) {
  const owned = useOwnedHeldItems(ctx, p);
  const [open, setOpen] = useState(false);
  if (!p.heldItem && owned.length === 0) return null;

  return (
    <SheetSection title="Objet tenu">
      <HeldItemSummary ctx={ctx} pokemon={p}>
        <button className="btn-primary max-sm:flex-1" onClick={() => setOpen(true)}>
          {p.heldItem ? 'Gérer l’objet' : 'Donner un objet'}
        </button>
      </HeldItemSummary>
      <HeldItemDialog ctx={ctx} pokemon={p} open={open} onClose={() => setOpen(false)} />
    </SheetSection>
  );
}
