/**
 * Grille des expéditions en cours, dont les cartes se déplacent par glisser-déposer.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import { expeditionEnv, zoneWeather } from '@poke/game-core';
import type { AbilityEnv, GameContext } from '@poke/game-core';
import type { ExpeditionDto, PokemonDto } from '@poke/shared';
import { shownPlaces, usePokemon, useShinyCharm } from '../../lib/queries';
import { DragGrip, startMouseDrag } from '../common/teamPicker/SortableSlot';
import { ActiveExpedition } from './ActiveExpedition';
import { useSlotOrder } from './slotOrder';
import type { ExpeditionActions } from './useExpeditionActions';

/** Talents d'une expédition en cours, à l'heure du départ (zone explorée) ; undefined = inconnu. */
function abilityEnvOf(
  ctx: GameContext,
  e: ExpeditionDto,
  team: PokemonDto[],
): AbilityEnv | undefined {
  const zone = e.zoneId ? ctx.zone(e.zoneId) : undefined;
  if (!zone) return undefined;
  const site = { ...zone, weather: zoneWeather(zone, Date.parse(e.startedAt)) };
  return expeditionEnv(site, team, e.localHour);
}

/**
 * Cartes des expéditions en cours, dans l'ordre choisi par le joueur. Les emplacements libres n'ont
 * pas de case : leur nombre est dans l'en-tête de la section.
 */
export function ActiveExpeditionGrid({
  ctx,
  active,
  slots,
  serverNow,
  actions,
}: {
  ctx: GameContext;
  active: ExpeditionDto[];
  /** Nombre d'emplacements ouverts au joueur. */
  slots: number;
  serverNow: number;
  actions: ExpeditionActions;
}) {
  const pokemon = usePokemon();
  const charm = useShinyCharm(ctx);
  const [slotOrder, reorder] = useSlotOrder(
    shownPlaces(
      slots,
      active.map((e) => e.slotIndex),
    ),
  );
  const bySlot = new Map(active.map((e) => [e.slotIndex, e]));
  const order = slotOrder.filter((slot) => bySlot.has(slot));
  const { claim, cancel } = actions;
  const pokemonById = new Map(pokemon.data?.map((p) => [p.id, p]));
  return (
    <Reorder.Group
      as="ul"
      axis="xy"
      values={order}
      onReorder={reorder}
      aria-label="Expéditions en cours"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3.5"
    >
      {order.map((slot) => {
        const exp = bySlot.get(slot)!;
        const team = exp.team.flatMap((id) => pokemonById.get(id) ?? []);
        const name = ctx.zone(exp.zoneId ?? '')?.name ?? ctx.quest(exp.questId ?? '')?.name;
        return (
          <DraggableCard key={exp.id} slot={slot} label={name ?? 'Expédition'}>
            {(grip) => (
              <ActiveExpedition
                ctx={ctx}
                expedition={exp}
                serverNow={serverNow}
                teamSpecies={exp.team.map((id) => pokemonById.get(id))}
                team={team}
                abilityEnv={abilityEnvOf(ctx, exp, team)}
                charm={charm}
                claiming={claim.isPending && claim.variables === exp.id}
                onClaim={() => claim.mutate(exp.id)}
                cancelling={cancel.isPending && cancel.variables === exp.id}
                onCancel={() => cancel.mutate(exp.id)}
                grip={grip}
              />
            )}
          </DraggableCard>
        );
      })}
    </Reorder.Group>
  );
}

/**
 * Carte à glisser : à la souris de n'importe où sauf ses boutons, au doigt par sa poignée (le reste
 * laisse défiler la page), au clavier avec espace puis les flèches (prévu par `Reorder`). Le groupe
 * `exp`, qui montre le résumé au survol, est retiré pendant le glisser.
 */
function DraggableCard({
  slot,
  label,
  children,
}: {
  slot: number;
  /** Nom de l'expédition, pour les lecteurs d'écran. */
  label: string;
  children: (grip: ReactNode) => ReactNode;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  return (
    <Reorder.Item
      as="li"
      value={slot}
      // La taille n'est pas animée : le contenu de la carte serait étiré.
      layout="position"
      dragListener={false}
      dragControls={controls}
      tabIndex={0}
      onPointerDown={(e) => startMouseDrag(e, controls)}
      onDragStart={() => {
        setDragging(true);
        // Le clic a donné le focus à la carte : sans lui, le résumé ne reste pas ouvert au dépôt.
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      }}
      onDragEnd={() => setDragging(false)}
      aria-label={`${label} (espace puis flèches pour déplacer)`}
      // Images inertes : sinon le navigateur lance son propre glisser d'image.
      className={`relative rounded-lg select-none [&_img]:pointer-events-none ${
        dragging
          ? 'cursor-grabbing shadow-xl ring-2 ring-amber-600 dark:ring-[#f8d878]'
          : 'group/exp cursor-grab'
      }`}
    >
      {children(<DragGrip controls={controls} />)}
    </Reorder.Item>
  );
}
