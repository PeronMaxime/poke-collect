/**
 * Onglet des souterrains : la galerie (fouille en cours et son avancement à travers les zones,
 * rappel, réclamation).
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { GameContext } from '@poke/game-core';
import type { ClaimDigsResponse, UndergroundDigDto } from '@poke/shared';
import { CancelButton } from '../../components/ui';
import { keys, recallDig, refresh } from '../../lib/queries';
import {
  errorText,
  formatCountdown,
  formatDuration,
  stacksText,
  typeLabel,
} from '../../lib/labels';
import {
  BuildingSection,
  EMPTY_PLACE,
  Notice,
  SMALL_BUTTON,
  StateTag,
} from '../buildings/BuildingParts';
import { DigDialog } from './DigDialog';
import { DigProgress } from './TierBar';
import { digStatus, useUndergroundState } from './useUndergroundState';

/** État de l'onglet : l'état commun des souterrains, plus le rappel d'une fouille. */
function useUndergroundPage({ ctx }: { ctx: GameContext }) {
  const queryClient = useQueryClient();
  const state = useUndergroundState();
  const recall = useMutation({
    mutationFn: (id: string) => recallDig(id),
    onSuccess: ({ loot }) => {
      // Fouille gardée (Roc Solide) : ses trouvailles s'affichent comme à la réclamation.
      if (loot.length === 0) return refresh(queryClient, keys.underground, keys.pokemon);
      state.setFound({ digs: 1, loot });
      return refresh(queryClient, keys.underground, keys.pokemon, keys.inventory);
    },
  });
  return {
    ...state,
    ctx,
    recall,
    pending: recall.isPending || state.claim.isPending,
    error: recall.error ?? state.claim.error,
  };
}

/** Ce qu'affichent les pièces de `UndergroundPage`. */
type UndergroundPageModel = ReturnType<typeof useUndergroundPage>;

/** Souterrains : les Pokémon Sol y creusent et rapportent des objets d'évolution. */
export function UndergroundPage({ ctx }: { ctx: GameContext }) {
  const m = useUndergroundPage({ ctx });
  const { dig, loaded, ready, claim, pending, error, found, setFound } = m;
  const type = typeLabel(ctx.balance.underground.requiredType);
  return (
    <div className="space-y-5">
      <BuildingSection
        id="underground.galleries"
        title="Souterrains"
        label="les souterrains"
        actions={
          <button
            className="btn-primary"
            disabled={ready === 0 || pending}
            onClick={() => claim.mutate()}
          >
            {claim.isPending ? 'Remontée…' : 'Récupérer'}
          </button>
        }
        intro={
          <>
            Envoie tes Pokémon de type {type} creuser dans la galerie, pour la durée de ton choix.
            Ils descendent de zone en zone au fil des heures, et ne trouvent que les objets de la
            zone où ils creusent : plus la fouille est longue, plus ils vont profond, vers des
            objets plus rares. Rappelés avant la fin, ils rentrent les mains vides, à moins qu’un
            talent de l’équipe ne leur fasse garder leurs trouvailles.
          </>
        }
      >
        {error && <Notice tone="bad">{errorText(error)}</Notice>}
        {found && <FoundNotice ctx={ctx} found={found} onClose={() => setFound(null)} />}
        {dig ? (
          <DigCard m={m} dig={dig} />
        ) : (
          loaded && (
            <div
              className={`flex min-h-32 flex-col items-center justify-center gap-3 p-2.5 ${EMPTY_PLACE}`}
            >
              <span className="text-sm">La galerie est libre.</span>
              <button className="btn-primary" onClick={() => m.setLaunching(true)}>
                Envoyer des Pokémon
              </button>
            </div>
          )
        )}
      </BuildingSection>

      {m.launching && <DigDialog ctx={ctx} openTierIds={m.openTierIds} onClose={m.closeLaunch} />}
    </div>
  );
}

/** Objets rapportés par la dernière réclamation. */
function FoundNotice({
  ctx,
  found,
  onClose,
}: {
  ctx: GameContext;
  found: ClaimDigsResponse;
  onClose: () => void;
}) {
  return (
    <Notice tone={found.loot.length > 0 ? 'ok' : 'warn'} onClose={onClose}>
      {found.loot.length > 0
        ? `Tes Pokémon remontent avec : ${stacksText(ctx, found.loot)}.`
        : 'Tes Pokémon remontent les mains vides cette fois. Une fouille plus longue rapporte davantage.'}
    </Notice>
  );
}

/** La fouille en cours : les Pokémon sur la barre des zones, le temps restant, le rappel. */
function DigCard({ m, dig }: { m: UndergroundPageModel; dig: UndergroundDigDto }) {
  const { ctx, serverNow, membersOf, recall, pending } = m;
  const where = digStatus(ctx, dig, serverNow);
  const { done, elapsed, end } = where;
  return (
    <div className={`tile flex flex-col gap-3 p-3 ${done ? 'border-amber-600 bg-done' : ''}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          {done ? 'Fouille terminée !' : `Tes Pokémon creusent : ${where.here}`}
        </span>
        {done ? (
          <StateTag tone="ready">Terminée</StateTag>
        ) : (
          where.next && (
            <span className="text-xs text-slate-500">
              {where.next.name} dans{' '}
              <span className="font-mono">{formatCountdown(where.next.in * 60_000)}</span>
            </span>
          )
        )}
      </div>
      <DigProgress
        ctx={ctx}
        minutes={dig.minutes}
        elapsed={elapsed}
        members={membersOf(dig)}
        descent={dig.bonuses.descent}
        route={dig.route}
      />
      <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-slate-500">
          Fouille de {formatDuration(dig.minutes)}
          {!done && (
            <>
              {' '}
              · fin dans <span className="font-mono">{formatCountdown(end - serverNow)}</span>
            </>
          )}
        </span>
        {done ? (
          <span className="font-bold text-amber-800 dark:text-[#f8d878]">
            Récupère leurs trouvailles !
          </span>
        ) : (
          <CancelButton
            trigger="Rappeler"
            label={
              dig.bonuses.keepOnRecall ? 'Rappeler avec leurs trouvailles' : 'Rappeler sans rien'
            }
            className={SMALL_BUTTON}
            pending={pending}
            onConfirm={() => recall.mutate(dig.id)}
          />
        )}
      </div>
    </div>
  );
}
