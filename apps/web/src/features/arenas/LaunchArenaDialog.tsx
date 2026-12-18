/**
 * Fenêtre de départ d'un défi d'arène : le champion (son équipe reste secrète), l'équipe du
 * joueur, les enjeux, puis le combat.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { GameContext } from '@poke/game-core';
import type { ArenaListEntryDto, StartArenaBattleInput } from '@poke/shared';
import { Modal, PokemonSprite } from '../../components/ui';
import { errorText } from '../../lib/labels';
import { keys, refresh, startArenaBattle } from '../../lib/queries';
import { CrossIcon, LAUNCH_DIALOG_CLASS, SheetSection, StatusPill } from '../common/dialogParts';
import type { StatusTone } from '../common/dialogParts';
import { BANNER_LABEL } from '../common/zoneBanner';
import { ruleText } from '../battles/launch/useLaunchBattle';
import { ArenaTeamBlock, useArenaTeam } from './ArenaTeamBlock';
import { formatBattlePoints, formatRenown } from './arenaTexts';

/** Départ d'un combat contre l'arène `arena`. */
export function LaunchArenaDialog({
  ctx,
  arena,
  onClose,
}: {
  ctx: GameContext;
  arena: ArenaListEntryDto;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const t = useArenaTeam(ctx);
  const start = useMutation({
    mutationFn: (input: StartArenaBattleInput) => startArenaBattle(arena.id, input),
    onSuccess: () => {
      onClose();
      return refresh(queryClient, keys.arenas, keys.arenaList, keys.pokemon);
    },
  });
  const { members, errors } = t;
  const status: { tone: StatusTone; text: string } =
    members.length === 0
      ? { tone: 'idle', text: 'Aucun Pokémon choisi' }
      : errors.length > 0
        ? { tone: 'bad', text: ruleText(errors[0]!) }
        : { tone: 'ok', text: 'Équipe prête' };
  const { win, loss } = arena.stakes;
  const settings = ctx.balance.arenas;

  return (
    <Modal closeButton={false} open onClose={onClose} wide className={LAUNCH_DIALOG_CLASS}>
      <header className="flex shrink-0 items-center gap-3 border-b-[3px] border-ink bg-tile px-3 py-3 sm:px-4">
        <span className="sprite-well size-16 shrink-0 overflow-hidden">
          {arena.favorite && (
            <PokemonSprite
              speciesId={arena.favorite.speciesId}
              formId={arena.favorite.formId}
              shiny={arena.favorite.shiny}
              size={60}
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className={`truncate ${BANNER_LABEL}`}>Arène de {arena.championName}</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Renommée {formatRenown(arena.championRenown)}
          </p>
        </div>
        <button
          type="button"
          className="btn-ghost px-2.5 py-2"
          aria-label="Fermer"
          onClick={onClose}
        >
          <CrossIcon />
        </button>
      </header>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-3 sm:p-4">
        <SheetSection title="Adversaires">
          <p className="text-sm">
            L’équipe de l’arène est secrète : jusqu’à {settings.maxTeamSize} Pokémon, joués par
            l’ordinateur dans l’ordre choisi par {arena.championName}. Tu la découvriras au combat.
          </p>
        </SheetSection>
        <section className="card p-3 [&>:first-child]:mt-0">
          <ArenaTeamBlock t={t} title={`Équipe · Arène de ${arena.championName}`} />
        </section>
        <SheetSection title="Enjeux">
          <div className="grid gap-1 text-sm">
            <p>
              <span className="font-semibold">Victoire :</span> +{formatRenown(win.renown)} renommée
              de dresseur
              {win.battlePoints > 0 && `, +${formatBattlePoints(win.battlePoints)}`}
            </p>
            <p>
              <span className="font-semibold">Défaite, fuite ou temps écoulé :</span> −
              {formatRenown(loss.renown)} renommée de dresseur
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Chaque Pokémon de l’arène vaincu rapporte de l’XP à ton équipe (pas en cas de fuite).
              Tes Pokémon mis K.O. le restent jusqu’à leurs soins au Centre Pokémon.
            </p>
          </div>
        </SheetSection>
      </div>
      <footer className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t-[3px] border-ink bg-tile px-3 py-2.5 sm:px-4">
        {start.error && (
          <p className="order-first w-full text-sm font-medium text-red-600 dark:text-red-400">
            {errorText(start.error)}
          </p>
        )}
        <span className="min-w-0 flex-1">
          <StatusPill tone={status.tone} text={status.text} />
        </span>
        <div className="grid w-full grid-cols-[auto_minmax(0,1fr)] gap-2 sm:flex sm:w-auto">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn-primary px-6 py-3"
            disabled={members.length === 0 || errors.length > 0 || start.isPending}
            onClick={() =>
              start.mutate({
                team: members.map((p) => p.id),
                moves: t.withMoves.map((m) => m.move),
              })
            }
          >
            Combattre
          </button>
        </div>
      </footer>
    </Modal>
  );
}
