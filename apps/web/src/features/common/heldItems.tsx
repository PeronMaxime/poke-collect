/**
 * Objets tenus à bonus, communs à la fiche du PC et au Sac : exemplaires possédés (niveau 1 dans le
 * Sac, niveaux suivants à part), badge de niveau, bonus d'un exemplaire.
 */
import { useMemo } from 'react';
import { canHoldItem, heldBonusEffect, heldBonusPercent, heldItemMaxLevel } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { PokemonDto } from '@poke/shared';
import { useHeldItemStock, useInventory } from '../../lib/queries';
import { heldBonusText, itemName } from '../../lib/labels';

/** Exemplaires d'un objet tenu à un niveau donné. */
export interface OwnedHeldItem {
  itemId: string;
  level: number;
  quantity: number;
}

/**
 * Objets tenus que le joueur possède sans qu'un Pokémon les tienne : niveau 1 (Sac) et exemplaires
 * améliorés, rangés par nom puis du plus haut niveau au plus bas. Avec `holder`, seulement ceux que
 * ce Pokémon peut tenir (`canHoldItem` : objets de son type, Plaques pour Arceus seul).
 */
export function useOwnedHeldItems(
  ctx: GameContext,
  holder?: Pick<PokemonDto, 'speciesId' | 'formId' | 'megaStone'>,
): OwnedHeldItem[] {
  const inventory = useInventory();
  const stock = useHeldItemStock();
  const speciesId = holder?.speciesId;
  const formId = holder?.formId ?? null;
  const megaStone = holder?.megaStone ?? null;
  return useMemo(() => {
    const bag = (inventory.data ?? [])
      .filter((s) => s.quantity > 0 && heldBonusEffect(ctx, s.itemId))
      .map((s) => ({ itemId: s.itemId, level: 1, quantity: s.quantity }));
    return [...bag, ...(stock.data ?? [])]
      .filter(
        (o) =>
          speciesId === undefined || canHoldItem(ctx, { speciesId, formId, megaStone }, o.itemId),
      )
      .sort(
        (a, b) =>
          itemName(ctx, a.itemId).localeCompare(itemName(ctx, b.itemId), 'fr') || b.level - a.level,
      );
  }, [ctx, inventory.data, stock.data, speciesId, formId, megaStone]);
}

/** Bonus d'un objet tenu à ce niveau, en toutes lettres ; vide pour un objet sans bonus. */
export function heldItemBonusText(ctx: GameContext, itemId: string, level: number): string {
  const effect = heldBonusEffect(ctx, itemId);
  return effect ? heldBonusText(effect, heldBonusPercent(ctx, effect, level)) : '';
}

/** Badge « Niv. 3/5 » d'un objet tenu. */
export function HeldLevelBadge({ ctx, level }: { ctx: GameContext; level: number }) {
  const max = heldItemMaxLevel(ctx);
  return (
    <span
      className={`shrink-0 rounded border-2 border-well-line px-1.5 font-mono text-[11px] ${
        level >= max ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200' : ''
      }`}
      title={level >= max ? 'Niveau maximal' : undefined}
    >
      Niv. {level}/{max}
    </span>
  );
}
