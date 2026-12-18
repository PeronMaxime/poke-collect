/**
 * Vue « Mon arène » : l'équipe qui défend son arène (Pokémon réservés tant qu'ils y sont), son
 * ouverture aux défis, son bilan et le journal des combats qui s'y sont livrés.
 */
import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { GameContext } from '@poke/game-core';
import type {
  ArenaDefenseDto,
  ArenaDefenseFighterDto,
  MyArenaDto,
  SaveArenaInput,
} from '@poke/shared';
import { PokemonSprite, ShinyStar } from '../../components/ui';
import { errorText, speciesName } from '../../lib/labels';
import { keys, markArenaJournalSeen, refresh, saveArena, useArenaJournal } from '../../lib/queries';
import { BuildingSection, EMPTY_PLACE, StateTag } from '../buildings/BuildingParts';
import { ruleText } from '../battles/launch/useLaunchBattle';
import { ArenaTeamBlock, useArenaTeam } from './ArenaTeamBlock';
import { formatDefenseDate, formatRenownDelta } from './arenaTexts';
import type { ArenasModel } from './useArenasPage';

/** Son arène et son journal. */
export function MyArenaPanel({ m }: { m: ArenasModel }) {
  const arena = m.data?.arena ?? null;
  if (!m.data) return <p className="text-sm text-slate-500">Chargement de ton arène…</p>;
  return (
    <>
      {/* Remonté à chaque enregistrement : l'équipe choisie repart de celle du serveur. */}
      <ArenaEditor
        key={arena ? `${arena.team.join()}|${arena.open}` : 'new'}
        ctx={m.ctx}
        arena={arena}
      />
      <DefenseJournal ctx={m.ctx} arena={arena} />
    </>
  );
}

/** Équipe et ouverture de son arène, enregistrées d'un bouton. */
function ArenaEditor({ ctx, arena }: { ctx: GameContext; arena: MyArenaDto | null }) {
  const queryClient = useQueryClient();
  const t = useArenaTeam(ctx, arena?.team ?? []);
  const [open, setOpen] = useState(arena?.open ?? true);
  const save = useMutation({
    mutationFn: (input: SaveArenaInput) => saveArena(input),
    onSuccess: () => refresh(queryClient, keys.arenas, keys.pokemon),
  });
  const team = t.members.map((p) => p.id);
  const moves = t.withMoves.map((p) => p.move);
  const savedMoves = new Map(t.members.map((p) => [p.id, p.dungeonMove]));
  const dirty =
    !arena ||
    team.join() !== arena.team.join() ||
    open !== arena.open ||
    t.withMoves.some((p) => JSON.stringify(p.move) !== JSON.stringify(savedMoves.get(p.id)));
  const invalid = team.length > 0 && t.errors.length > 0;
  return (
    <BuildingSection
      id="arenas.mine"
      title="Mon arène"
      label="ton arène"
      count={arena ? `${arena.wins} / ${arena.losses}` : undefined}
      countTitle="Défenses réussies / perdues"
      intro="Choisis l’équipe qui défend ton arène et l’ordre de ses Pokémon : les autres dresseurs l’affrontent contre l’ordinateur, sans la connaître d’avance. Tant qu’ils la défendent, tes Pokémon sont réservés (ni expédition, ni combat, ni pension) ; retire-les de l’équipe pour les libérer."
      className="space-y-3"
    >
      <ArenaTeamBlock t={t} title="Équipe de mon arène" />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={open && team.length > 0}
          disabled={team.length === 0}
          onChange={(e) => setOpen(e.target.checked)}
        />
        Ouverte aux défis des autres dresseurs
      </label>
      {invalid && <p className="text-sm text-red-600">{ruleText(t.errors[0]!)}</p>}
      {save.error && <p className="text-sm text-red-600">{errorText(save.error)}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        {arena && arena.team.length > 0 && (
          <button
            type="button"
            className="btn-ghost"
            disabled={save.isPending}
            onClick={() => save.mutate({ team: [], moves: [], open: false })}
          >
            Libérer tous les Pokémon
          </button>
        )}
        <button
          type="button"
          className="btn-primary"
          disabled={!dirty || invalid || save.isPending}
          onClick={() => save.mutate({ team, moves, open: open && team.length > 0 })}
        >
          Enregistrer
        </button>
      </div>
    </BuildingSection>
  );
}

/** Derniers combats livrés dans son arène ; les ouvrir les marque comme lus. */
function DefenseJournal({ ctx, arena }: { ctx: GameContext; arena: MyArenaDto | null }) {
  const queryClient = useQueryClient();
  const journal = useArenaJournal(!!arena);
  const unseen = arena?.unseenDefenses ?? 0;
  useEffect(() => {
    if (unseen === 0) return;
    markArenaJournalSeen()
      .then(() => refresh(queryClient, keys.arenas))
      .catch(() => {
        // Échec : la pastille restera jusqu'à la prochaine visite.
      });
  }, [unseen, queryClient]);
  const defenses = journal.data?.defenses ?? [];
  return (
    <BuildingSection
      id="arenas.journal"
      title="Journal des défenses"
      label="le journal des défenses"
      count={defenses.length || undefined}
      countTitle="Derniers combats dans ton arène"
    >
      {defenses.length === 0 ? (
        <div className={`grid min-h-16 place-items-center p-4 text-center text-sm ${EMPTY_PLACE}`}>
          Aucun dresseur n’a encore défié ton arène.
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 text-sm dark:divide-slate-700">
          {defenses.map((d) => (
            <DefenseRow key={d.id} ctx={ctx} defense={d} />
          ))}
        </ul>
      )}
    </BuildingSection>
  );
}

/** Une défense du journal, dépliable : les deux équipes et leurs Pokémon mis K.O. */
function DefenseRow({ ctx, defense: d }: { ctx: GameContext; defense: ArenaDefenseDto }) {
  return (
    <li>
      <details className="group py-2">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
          {/* Même chevron pixel art que les sections repliables : à droite fermé, en bas ouvert. */}
          <svg
            viewBox="0 0 7 4"
            width="11"
            height="7"
            shapeRendering="crispEdges"
            aria-hidden
            className="shrink-0 -rotate-90 text-slate-500 transition-transform group-open:rotate-0"
          >
            <path d="M0 0h7v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h-1z" fill="currentColor" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="font-semibold">{d.challengerName}</span>{' '}
            {d.outcome === 'win' ? 'a été repoussé' : 'a vaincu ton arène'}
          </span>
          <span
            className={`font-semibold ${d.renownDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
          >
            {formatRenownDelta(d.renownDelta)}
          </span>
          <span className="text-xs text-slate-500">{formatDefenseDate(d.at)}</span>
        </summary>
        <div className="mt-2 grid gap-3 pl-5 sm:grid-cols-2">
          <DefenseTeam ctx={ctx} title={`Équipe de ${d.challengerName}`} team={d.challengerTeam} />
          <DefenseTeam ctx={ctx} title="Ton arène" team={d.championTeam} />
        </div>
      </details>
    </li>
  );
}

/** Une équipe d'un combat du journal, dans son ordre, avec ses Pokémon mis K.O. */
function DefenseTeam({
  ctx,
  title,
  team,
}: {
  ctx: GameContext;
  title: string;
  team: ArenaDefenseFighterDto[];
}) {
  const knockedOut = team.filter((f) => f.knockedOut).length;
  return (
    <div>
      <p className="mb-1 text-xs text-slate-500">
        {title} · {knockedOut} / {team.length} K.O.
      </p>
      <ul className="space-y-1">
        {team.map((f, i) => (
          <li key={i} className="flex items-center gap-2">
            <span className="sprite-well size-9 shrink-0">
              <PokemonSprite
                speciesId={f.speciesId}
                formId={f.formId}
                shiny={f.isShiny}
                size={32}
                className={f.knockedOut ? 'opacity-40 grayscale' : ''}
              />
            </span>
            <span className="min-w-0 flex-1 truncate">
              {speciesName(ctx, f.speciesId, f.formId)} {f.isShiny && <ShinyStar />}
            </span>
            <span className="text-xs text-slate-500">N.{f.level}</span>
            {f.knockedOut && <StateTag tone="bad">K.O.</StateTag>}
          </li>
        ))}
      </ul>
    </div>
  );
}
