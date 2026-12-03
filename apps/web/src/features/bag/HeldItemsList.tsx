/**
 * Rubrique « Objets tenus » du Sac : chaque objet par niveau (le niveau 1 avec le Sac, les
 * exemplaires améliorés à part), son bonus et l'amélioration d'un exemplaire.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { heldUpgradeCost } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { HeldItemInput } from '@poke/shared';
import { keys, refresh, upgradeBagHeldItem, useItemQuantities } from '../../lib/queries';
import { RARITY_LABELS, RARITY_STYLES, errorText, itemIcon, itemName } from '../../lib/labels';
import { plural } from '../buildings/tileParts';
import { HeldLevelBadge, heldItemBonusText } from '../common/heldItems';
import type { OwnedHeldItem } from '../common/heldItems';

/** Liste des objets tenus possédés hors des Pokémon (voir `useOwnedHeldItems`). */
export function HeldItemsList({ ctx, owned }: { ctx: GameContext; owned: OwnedHeldItem[] }) {
  const queryClient = useQueryClient();
  const upgrade = useMutation({
    mutationFn: (input: HeldItemInput) => upgradeBagHeldItem(input),
    onSuccess: () => refresh(queryClient, keys.inventory, keys.heldItems),
  });
  return (
    <>
      <p className="mb-2 text-xs text-slate-500">
        À donner à un Pokémon depuis sa fiche du PC. Améliorer un objet consomme des exemplaires
        identiques au niveau 1.
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {owned.map((o) => (
          <HeldItemCard
            key={`${o.itemId}:${o.level}`}
            ctx={ctx}
            owned={o}
            pending={upgrade.isPending}
            onUpgrade={() => upgrade.mutate({ itemId: o.itemId, level: o.level })}
          />
        ))}
      </ul>
      {!!upgrade.error && <p className="mt-2 text-xs text-red-600">{errorText(upgrade.error)}</p>}
    </>
  );
}

/** Carte d'un objet tenu à un niveau : bonus, quantité, amélioration d'un exemplaire. */
function HeldItemCard({
  ctx,
  owned: o,
  pending,
  onUpgrade,
}: {
  ctx: GameContext;
  owned: OwnedHeldItem;
  pending: boolean;
  onUpgrade: () => void;
}) {
  const quantity = useItemQuantities();
  const item = ctx.item(o.itemId);
  const cost = heldUpgradeCost(ctx, o.level);
  // Au niveau 1, l'exemplaire amélioré vient lui aussi du Sac.
  const needed = cost === null ? null : cost + (o.level === 1 ? 1 : 0);
  const have = quantity(o.itemId);
  return (
    <li className="card flex items-center gap-3 p-3">
      <img
        src={itemIcon(ctx, o.itemId)}
        alt=""
        className="h-10 w-10 shrink-0 [image-rendering:pixelated]"
      />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2">
          <span className="flex flex-wrap items-center gap-2 font-medium">
            {itemName(ctx, o.itemId)} <HeldLevelBadge ctx={ctx} level={o.level} />
          </span>
          <span className="font-mono text-sm">× {o.quantity}</span>
        </p>
        {item && (
          <p className={`text-xs ${RARITY_STYLES[item.rarity]}`}>
            {RARITY_LABELS[item.rarity]} · {heldItemBonusText(ctx, o.itemId, o.level)}
          </p>
        )}
        <p className="text-xs text-slate-500">
          {cost === null
            ? 'Niveau maximal.'
            : `Niveau ${o.level + 1} : ${heldItemBonusText(ctx, o.itemId, o.level + 1)}, contre ${plural(cost, o.level === 1 ? 'autre' : 'exemplaire')} au niveau 1.`}
        </p>
      </div>
      {needed !== null && (
        <button
          className="btn-primary shrink-0"
          disabled={pending || have < needed}
          title={have < needed ? `Il te faut ${needed} exemplaires au niveau 1` : undefined}
          onClick={onUpgrade}
        >
          Améliorer
        </button>
      )}
    </li>
  );
}
