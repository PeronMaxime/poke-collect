/**
 * Images du casino : les cinq symboles de la machine à sous et le jeton.
 */
import type { SlotSymbol } from '@poke/content';
import type { GameContext } from '@poke/game-core';
import { itemIcon } from '../../lib/labels';

/** Nom de chaque symbole (texte de remplacement des images). */
const SLOT_SYMBOL_LABELS: Record<SlotSymbol, string> = {
  seven: '7',
  'big-nugget': 'Maxi Pépite',
  'big-mushroom': 'Gros Champi',
  'great-ball': 'Super Ball',
  berry: 'Baie Nanana',
};

/** Objet montré par chaque symbole sauf le 7 (icône du jeu). */
const SYMBOL_ITEMS: Partial<Record<SlotSymbol, string>> = {
  'big-nugget': 'big-nugget',
  'big-mushroom': 'big-mushroom',
  'great-ball': 'great-ball',
  berry: 'nanab-berry',
};

/** Un symbole de la machine, à la taille `size` (px) ; le 7 est dessiné en texte. */
export function SlotSymbolIcon({
  ctx,
  symbol,
  size = 56,
}: {
  ctx: GameContext;
  symbol: SlotSymbol;
  size?: number;
}) {
  const label = SLOT_SYMBOL_LABELS[symbol];
  const item = SYMBOL_ITEMS[symbol];
  if (item) {
    return (
      <img
        src={itemIcon(ctx, item)}
        alt={label}
        width={size * 0.7}
        height={size * 0.7}
        className="[image-rendering:pixelated]"
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={label}
      className="grid place-items-center font-black leading-none text-red-600 [text-shadow:2px_2px_0_#fbbf24,-1px_-1px_0_#7f1d1d] dark:text-red-400"
      style={{ width: size, height: size, fontSize: size * 0.8 }}
    >
      7
    </span>
  );
}

/** Jeton du casino : pièce dorée marquée d'un J. */
export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="inline-grid shrink-0 place-items-center rounded-full border-2 border-amber-700 bg-gradient-to-br from-yellow-200 to-amber-400 font-black text-amber-800"
      style={{ width: size, height: size, fontSize: size * 0.55 }}
    >
      J
    </span>
  );
}
