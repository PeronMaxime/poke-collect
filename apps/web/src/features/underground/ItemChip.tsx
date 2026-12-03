/**
 * Pastille d'un objet des souterrains : icône et nom, suivis d'un détail (chance ou quantité).
 */
import type { ReactNode } from 'react';
import type { GameContext } from '@poke/game-core';
import { itemIcon, itemName } from '../../lib/labels';

/** Un objet possible d'un palier ; `children` s'affiche après le nom (pourcentage, × quantité). */
export function ItemChip({
  ctx,
  itemId,
  children,
}: {
  ctx: GameContext;
  itemId: string;
  children?: ReactNode;
}) {
  const name = itemName(ctx, itemId);
  return (
    <li className="tile flex items-center gap-1 py-0.5 pr-2 pl-0.5 text-xs" title={name}>
      <img src={itemIcon(ctx, itemId)} alt="" className="size-6 [image-rendering:pixelated]" />
      <span className="max-w-28 truncate">{name}</span>
      {children}
    </li>
  );
}
