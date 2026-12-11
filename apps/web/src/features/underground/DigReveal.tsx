/**
 * Fenêtre du retour d'une fouille, ouverte à la réclamation (onglet ou widget) et au rappel d'une
 * fouille gardée : les Pokémon qui remontent, puis leurs trouvailles une à une, et la relance à
 * l'identique.
 */
import { motion, useReducedMotion } from 'motion/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { GameContext } from '@poke/game-core';
import type { ClaimDigsResponse, PokemonDto, StartDigInput } from '@poke/shared';
import { Modal } from '../../components/ui';
import { refreshAfterDigStart, startDig } from '../../lib/queries';
import { errorText, itemIcon, itemName } from '../../lib/labels';
import { plural } from '../buildings/tileParts';
import { LAUNCH_DIALOG_CLASS, ResultFrame } from '../common/dialogParts';
import { Diggers } from './Diggers';

/** Résultat d'une remontée : la réponse du serveur, et la fouille telle qu'elle était partie. */
export interface DigFound extends ClaimDigsResponse {
  /** Pokémon de la fouille, lus avant la réclamation (le PC rechargé ne les dit plus occupés). */
  members: readonly PokemonDto[];
  /** Départ de la fouille (Pokémon, durée, parcours), pour la relancer à l'identique ; null sans fouille lue. */
  relaunch: StartDigInput | null;
}

/** Secondes entre deux trouvailles. */
const STEP = 0.12;

/** Retour des souterrains : fermée quand `data` est nul. */
export function DigReveal({
  ctx,
  data,
  onClose,
}: {
  ctx: GameContext;
  data: DigFound | null;
  onClose: () => void;
}) {
  return (
    <Modal
      closeButton={false}
      open={!!data}
      onClose={onClose}
      className={`${LAUNCH_DIALOG_CLASS} max-w-[46rem]!`}
    >
      {data && <DigRevealContent ctx={ctx} data={data} onClose={onClose} />}
    </Modal>
  );
}

/**
 * Contenu de la fenêtre. « Renvoyer creuser » relance la fouille à l'identique (mêmes Pokémon, même
 * durée, même parcours) sans repasser par la fenêtre de départ ; le serveur revérifie tout.
 */
function DigRevealContent({
  ctx,
  data,
  onClose,
}: {
  ctx: GameContext;
  data: DigFound;
  onClose: () => void;
}) {
  const instant = useReducedMotion();
  const queryClient = useQueryClient();
  const relaunch = useMutation({
    mutationFn: (input: StartDigInput) => startDig(input),
    onSuccess: () => {
      onClose();
      return refreshAfterDigStart(queryClient);
    },
  });
  const again = data.relaunch;
  const total = data.loot.reduce((sum, s) => sum + s.quantity, 0);
  return (
    <ResultFrame
      title="Retour des souterrains"
      onClose={onClose}
      footer={
        <>
          {again && (
            <button
              className="btn-ghost"
              disabled={relaunch.isPending}
              onClick={() => relaunch.mutate(again)}
              title="Renvoyer les mêmes Pokémon creuser aussi longtemps, par le même parcours"
            >
              {relaunch.isPending ? 'Départ…' : 'Renvoyer creuser'}
            </button>
          )}
          <button className="btn-primary px-6 py-3" onClick={onClose}>
            Continuer
          </button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-2 py-1 text-center">
        {data.members.length > 0 && (
          <motion.div
            initial={instant ? false : { y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Diggers members={data.members} size={56} walking={false} />
          </motion.div>
        )}
        <p className="text-sm">
          {data.loot.length > 0
            ? `Tes Pokémon remontent avec ${plural(total, 'objet')} !`
            : 'Tes Pokémon remontent les mains vides cette fois. Une fouille plus longue rapporte davantage.'}
        </p>
        {relaunch.error && (
          <p className="text-sm text-red-600 dark:text-red-400">
            Relance impossible : {errorText(relaunch.error)}
          </p>
        )}
      </div>
      {data.loot.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {data.loot.map((s, i) => {
            const name = itemName(ctx, s.itemId);
            return (
              <motion.li
                key={s.itemId}
                className="tile flex items-center gap-2 p-1.5"
                title={name}
                initial={instant ? false : { opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 + i * STEP }}
              >
                <span className="sprite-well grid size-10 shrink-0 place-items-center">
                  <img
                    src={itemIcon(ctx, s.itemId)}
                    alt=""
                    className="size-8 [image-rendering:pixelated]"
                  />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">{name}</span>
                <span className="shrink-0 text-sm font-semibold">× {s.quantity}</span>
              </motion.li>
            );
          })}
        </ul>
      )}
    </ResultFrame>
  );
}
