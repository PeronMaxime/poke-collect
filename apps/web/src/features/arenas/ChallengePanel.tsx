import type { ArenaListEntryDto } from '@poke/shared';
import { PokemonSprite } from '../../components/ui';
import { formatCountdown, formatDuration } from '../../lib/labels';
import { useArenaList } from '../../lib/queries';
import { BuildingSection, EMPTY_PLACE } from '../buildings/BuildingParts';
import { formatBattlePoints, formatRenown } from './arenaTexts';
import type { ArenasModel } from './useArenasPage';

/**
 * Vue « Défier une arène » : les arènes ouvertes des autres dresseurs, les plus renommées
 * d'abord, avec ce que la victoire ou la défaite rapporterait. Leur équipe reste secrète.
 */
export function ChallengePanel({ m }: { m: ArenasModel }) {
  const { ctx, data, serverNow } = m;
  const list = useArenaList();
  const settings = ctx.balance.arenas;
  const cooldownUntil = data?.cooldownUntil ? Date.parse(data.cooldownUntil) : null;
  const resting = cooldownUntil !== null && cooldownUntil > serverNow ? cooldownUntil : null;
  const arenas = list.data?.arenas ?? [];
  return (
    <BuildingSection
      id="arenas.challenge"
      title="Arènes des dresseurs"
      label="les arènes à défier"
      count={arenas.length || undefined}
      countTitle="Arènes ouvertes"
      intro={`Affronte l’équipe d’un autre dresseur, jouée par l’ordinateur : tu ne la découvres qu’au combat. Une victoire rapporte de la renommée de dresseur et des Points Combat (d’autant plus que l’arène est renommée) ; une défaite ou une fuite en fait perdre. Repos de ${formatDuration(settings.cooldownMinutes)} entre deux combats d’arène, et une même arène ne se défie qu’une fois toutes les ${settings.sameArenaHours} h.`}
      className="space-y-3 @container"
    >
      {resting !== null && (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Tu te reposes encore {formatCountdown(resting - serverNow)} avant ton prochain combat
          d’arène.
        </p>
      )}
      {list.isPending ? (
        <p className="text-sm text-slate-500">Chargement des arènes…</p>
      ) : arenas.length === 0 ? (
        <div className={`grid min-h-24 place-items-center p-4 text-center text-sm ${EMPTY_PLACE}`}>
          Aucune arène ouverte pour le moment. Reviens plus tard, ou ouvre la tienne !
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 @xl:grid-cols-2">
          {arenas.map((arena) => (
            <ArenaCard
              key={arena.id}
              arena={arena}
              serverNow={serverNow}
              blocked={
                m.active
                  ? 'Termine d’abord ton combat d’arène'
                  : resting !== null
                    ? 'Tu te reposes'
                    : null
              }
              onChallenge={() => m.setLaunch(arena)}
            />
          ))}
        </ul>
      )}
    </BuildingSection>
  );
}

/** Une arène à défier : son champion, sa renommée, son bilan et les enjeux du combat. */
function ArenaCard({
  arena,
  serverNow,
  blocked,
  onChallenge,
}: {
  arena: ArenaListEntryDto;
  serverNow: number;
  /** Ce qui empêche tout combat d'arène maintenant ; null = rien. */
  blocked: string | null;
  onChallenge: () => void;
}) {
  const rested = arena.restedUntil ? Date.parse(arena.restedUntil) : null;
  const restLeft = rested !== null && rested > serverNow ? rested - serverNow : null;
  const { win, loss } = arena.stakes;
  return (
    <li className="card flex flex-col gap-3 p-3">
      <div className="flex items-center gap-3">
        <span className="sprite-well size-14 shrink-0 overflow-hidden">
          {arena.favorite && (
            <PokemonSprite
              speciesId={arena.favorite.speciesId}
              formId={arena.favorite.formId}
              shiny={arena.favorite.shiny}
              size={52}
            />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">Arène de {arena.championName}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Renommée {formatRenown(arena.championRenown)} · {arena.wins} défense
            {arena.wins > 1 ? 's' : ''} réussie{arena.wins > 1 ? 's' : ''}, {arena.losses} perdue
            {arena.losses > 1 ? 's' : ''}
          </p>
        </div>
      </div>
      <p className="text-sm">
        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
          Victoire : +{formatRenown(win.renown)} renommée
          {win.battlePoints > 0 && `, +${formatBattlePoints(win.battlePoints)}`}
        </span>
        {' · '}
        <span className="font-semibold text-red-600 dark:text-red-400">
          Défaite : −{formatRenown(loss.renown)}
        </span>
      </p>
      <button
        type="button"
        className="btn-primary self-end"
        disabled={blocked !== null || restLeft !== null}
        title={blocked ?? undefined}
        onClick={onChallenge}
      >
        {restLeft !== null ? `Déjà défiée · ${formatCountdown(restLeft)}` : 'Défier'}
      </button>
    </li>
  );
}
