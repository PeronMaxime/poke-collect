/**
 * Fenêtre « Objets tenus » de la fiche d'un Pokémon du PC : l'objet qu'il tient (amélioration,
 * retrait) et les objets du Sac à lui donner ou à échanger.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { heldUpgradeCost } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { HeldItemInput, PokemonDto } from '@poke/shared';
import { Modal, PokemonSprite } from '../../../components/ui';
import {
  holdItem,
  keys,
  patchPokemon,
  PROGRESS_KEYS,
  refresh,
  removeHeldItem,
  upgradePokemonHeldItem,
  useItemQuantities,
} from '../../../lib/queries';
import { capitalize, errorText, itemIcon, itemName, speciesName } from '../../../lib/labels';
import { LAUNCH_DIALOG_CLASS, SheetSection, StatusPill } from '../../common/dialogParts';
import { HeldLevelBadge, heldItemBonusText, useOwnedHeldItems } from '../../common/heldItems';
import type { OwnedHeldItem } from '../../common/heldItems';
import { HUD_PILL } from './parts';

/** Liste du Sac où se range un objet tenu de ce niveau : le niveau 1 avec les objets, au-delà à part. */
const stockKey = (level: number) => (level <= 1 ? keys.inventory : keys.heldItems);

/**
 * Donner, reprendre, améliorer : le Pokémon est mis à jour sur place ; seules les listes du Sac
 * touchées sont rechargées (`levels` : niveaux des objets pris ou rendus) ; `done` dit ce qui vient
 * de se passer.
 */
function useHeldItemActions(ctx: GameContext, p: PokemonDto) {
  const queryClient = useQueryClient();
  const [done, setDone] = useState<string | null>(null);
  const name = speciesName(ctx, p.speciesId, p.formId);
  const after =
    (message: (updated: PokemonDto) => string, levels: readonly number[]) =>
    (updated: PokemonDto) => {
      setDone(message(updated));
      patchPokemon(queryClient, updated);
      // Une Plaque change la forme d'un Pokémon à Multi-Type : nouvelle forme au Pokédex.
      const formChanged = updated.formId !== p.formId;
      return refresh(
        queryClient,
        ...new Set(levels.map(stockKey)),
        ...(formChanged ? PROGRESS_KEYS : []),
      );
    };
  const heldLevel = p.heldItem ? [p.heldItem.level] : [];
  const hold = useMutation({
    mutationFn: (input: HeldItemInput) => holdItem(p.id, input),
    onSuccess: (updated, input) =>
      after(
        (u) => `${name} tient maintenant : ${itemName(ctx, u.heldItem!.itemId)}.`,
        [input.level, ...heldLevel],
      )(updated),
  });
  const remove = useMutation({
    mutationFn: () => removeHeldItem(p.id),
    onSuccess: after(() => `Objet retiré : il est revenu dans ton sac.`, heldLevel),
  });
  const upgrade = useMutation({
    mutationFn: () => upgradePokemonHeldItem(p.id),
    // L'amélioration consomme des exemplaires du Sac (niveau 1).
    onSuccess: after(
      (u) => `${itemName(ctx, u.heldItem!.itemId)} passe au niveau ${u.heldItem!.level}.`,
      [1],
    ),
  });
  const run = (action: () => void) => {
    setDone(null);
    action();
  };
  const reset = () => {
    setDone(null);
    hold.reset();
    remove.reset();
    upgrade.reset();
  };
  return {
    hold: (input: HeldItemInput) => run(() => hold.mutate(input)),
    remove: () => run(() => remove.mutate()),
    upgrade: () => run(() => upgrade.mutate()),
    pending: hold.isPending || remove.isPending || upgrade.isPending,
    error: hold.error ?? remove.error ?? upgrade.error,
    done,
    reset,
  };
}

/** Fenêtre des objets tenus du Pokémon `p` (voir l'en-tête du fichier). */
export function HeldItemDialog({
  ctx,
  pokemon: p,
  open,
  onClose,
}: {
  ctx: GameContext;
  pokemon: PokemonDto;
  open: boolean;
  onClose: () => void;
}) {
  const owned = useOwnedHeldItems(ctx, p);
  const actions = useHeldItemActions(ctx, p);
  const close = () => {
    actions.reset();
    onClose();
  };
  const disabled = actions.pending || p.busy;
  const busyTitle = p.busy ? 'Le Pokémon doit être disponible (ni en activité)' : undefined;

  return (
    <Modal closeButton={false} open={open} onClose={close} wide className={LAUNCH_DIALOG_CLASS}>
      <header className="flex shrink-0 items-center gap-2 border-b-[3px] border-ink bg-hud px-3 py-2 text-white sm:gap-3 sm:px-4">
        <PokemonSprite
          speciesId={p.speciesId}
          formId={p.formId}
          shiny={p.isShiny}
          size={40}
          className="-my-1 shrink-0"
        />
        <h2 className="min-w-0 truncate font-pixel text-xs text-[#f8d030] uppercase sm:text-sm">
          Objets tenus · {speciesName(ctx, p.speciesId, p.formId)}
        </h2>
        <span className={HUD_PILL}>N.{p.level}</span>
        <div className="flex-1" />
        <button
          type="button"
          className="btn size-10 shrink-0 border-[#0b0f1e] bg-brand-500 p-0 text-white"
          onClick={close}
          aria-label="Fermer"
          title="Fermer (Échap)"
        >
          ✕
        </button>
      </header>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 sm:p-4">
        {p.busy && (
          <p className="rounded-md border-2 border-sky-700 bg-sky-50 px-3 py-2 text-sm text-sky-800 dark:border-sky-400 dark:bg-sky-950 dark:text-sky-300">
            Le Pokémon doit être disponible (ni en activité) pour changer d’objet.
          </p>
        )}
        {actions.done && <StatusPill tone="ok" text={actions.done} />}
        {!!actions.error && <StatusPill tone="bad" text={errorText(actions.error)} />}

        <SheetSection title="Objet tenu">
          <HeldItemSummary ctx={ctx} pokemon={p}>
            {p.heldItem && (
              <HeldItemActions
                ctx={ctx}
                pokemon={p}
                disabled={disabled}
                busyTitle={busyTitle}
                onUpgrade={actions.upgrade}
                onRemove={actions.remove}
              />
            )}
          </HeldItemSummary>
        </SheetSection>

        <SheetSection title="Dans ton sac">
          {owned.length > 0 ? (
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {owned.map((o) => (
                <HeldItemChoice
                  key={`${o.itemId}:${o.level}`}
                  ctx={ctx}
                  owned={o}
                  swap={!!p.heldItem}
                  disabled={disabled}
                  busyTitle={busyTitle}
                  onHold={() => actions.hold({ itemId: o.itemId, level: o.level })}
                />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              Aucun objet que ce Pokémon peut tenir dans ton sac. On en trouve au palier 2 des
              souterrains (Profondeurs et Cavernes Oubliées).
            </p>
          )}
        </SheetSection>
      </div>
    </Modal>
  );
}

/**
 * Carte de l'objet que tient le Pokémon (bonus, prochain niveau et son prix), ou « ne tient aucun
 * objet » ; `children` : ses boutons, à droite. Reprise telle quelle par la fiche du PC.
 */
export function HeldItemSummary({
  ctx,
  pokemon: p,
  children,
}: {
  ctx: GameContext;
  pokemon: PokemonDto;
  children?: ReactNode;
}) {
  const quantity = useItemQuantities();
  const held = p.heldItem;
  const cost = held ? heldUpgradeCost(ctx, held.level) : null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border-2 border-well-line bg-well p-2 text-xs">
      {held ? (
        <>
          <img
            src={itemIcon(ctx, held.itemId)}
            alt=""
            width={32}
            height={32}
            className="[image-rendering:pixelated]"
          />
          <div className="min-w-32 flex-1">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              {itemName(ctx, held.itemId)} <HeldLevelBadge ctx={ctx} level={held.level} />
            </p>
            <p>{capitalize(heldItemBonusText(ctx, held.itemId, held.level))}</p>
            {cost !== null ? (
              <p className="text-slate-500">
                Niveau {held.level + 1} : {heldItemBonusText(ctx, held.itemId, held.level + 1)},
                contre {cost} {itemName(ctx, held.itemId)} (tu en as {quantity(held.itemId)}).
              </p>
            ) : (
              <p className="text-slate-500">Niveau maximal atteint.</p>
            )}
          </div>
        </>
      ) : (
        <p className="min-w-32 flex-1 text-sm text-slate-500">Ce Pokémon ne tient aucun objet.</p>
      )}
      {children && <div className="flex shrink-0 flex-wrap gap-2 max-sm:w-full">{children}</div>}
    </div>
  );
}

/** Boutons de la fenêtre pour l'objet tenu : Améliorer (s'il reste un niveau) et Retirer. */
function HeldItemActions({
  ctx,
  pokemon: p,
  disabled,
  busyTitle,
  onUpgrade,
  onRemove,
}: {
  ctx: GameContext;
  pokemon: PokemonDto;
  disabled: boolean;
  busyTitle: string | undefined;
  onUpgrade: () => void;
  onRemove: () => void;
}) {
  const quantity = useItemQuantities();
  const { itemId, level } = p.heldItem!;
  const cost = heldUpgradeCost(ctx, level);
  const have = quantity(itemId);
  return (
    <>
      {cost !== null && (
        <button
          className="btn-primary max-sm:flex-1"
          disabled={disabled || have < cost}
          title={busyTitle ?? (have < cost ? `Il te faut ${cost} exemplaires` : undefined)}
          onClick={onUpgrade}
        >
          Améliorer
        </button>
      )}
      <button
        className="btn-ghost max-sm:flex-1"
        disabled={disabled}
        title={busyTitle}
        onClick={onRemove}
      >
        Retirer
      </button>
    </>
  );
}

/** Un objet du Sac à donner (ou à échanger contre celui qu'il tient). */
function HeldItemChoice({
  ctx,
  owned: o,
  swap,
  disabled,
  busyTitle,
  onHold,
}: {
  ctx: GameContext;
  owned: OwnedHeldItem;
  swap: boolean;
  disabled: boolean;
  busyTitle: string | undefined;
  onHold: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-md border-2 border-well-line p-2 text-xs">
      <img
        src={itemIcon(ctx, o.itemId)}
        alt=""
        width={32}
        height={32}
        className="[image-rendering:pixelated]"
      />
      <div className="min-w-32 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {itemName(ctx, o.itemId)} <HeldLevelBadge ctx={ctx} level={o.level} />
          <span className="font-mono text-xs">× {o.quantity}</span>
        </p>
        <p className="text-slate-500">{capitalize(heldItemBonusText(ctx, o.itemId, o.level))}</p>
      </div>
      <button
        className="btn-primary shrink-0 max-sm:w-full"
        disabled={disabled}
        title={busyTitle}
        onClick={onHold}
      >
        {swap ? 'Échanger' : 'Donner'}
      </button>
    </li>
  );
}
