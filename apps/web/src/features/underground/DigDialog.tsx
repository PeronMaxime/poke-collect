/**
 * Fenêtre de départ d'une fouille : Pokémon envoyés (seulement du type exigé), parcours (une zone
 * par palier, touchée dans l'arbre des zones), durée réglée à l'ascenseur et, en face de chaque
 * palier, les coups de pioche qui y seront donnés et la chance d'en trouver chaque objet
 * (`DigShaft`).
 */
import { memo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  canDig,
  digBonuses,
  digCount,
  digPreview,
  digRoute,
  digStops,
  isValidDigRoute,
  strokeMinutes,
  teamPower,
  zoneDigCounts,
} from '@poke/game-core';
import type {
  AbilityEnv,
  AbilityHolder,
  DigBonuses,
  ExpeditionSite,
  GameContext,
} from '@poke/game-core';
import { Modal } from '../../components/ui';
import { refreshAfterDigStart, startDig } from '../../lib/queries';
import {
  errorText,
  formatDuration,
  speciesName,
  typeLabel,
  unlockConditionText,
} from '../../lib/labels';
import { readStoredJson, writeStoredJson } from '../../lib/storage';
import { TeamPicker } from '../common/TeamPicker';
import { TeamSection } from '../common/TeamSection';
import { useTeamPicker } from '../common/teamPicker/useTeamPicker';
import { plural } from '../buildings/tileParts';
import { formatChance } from '../expeditions/launch/preview';
import { DigShaft } from './DigShaft';
import { nearestStop } from './durationScale';

/** Dernière durée choisie, reprise à la prochaine fouille (propre à l'appareil). */
const DURATION_KEY = 'dexpedition.digMinutes';

/** Dernier parcours choisi, repris pour ses zones encore ouvertes (propre à l'appareil). */
const ROUTE_KEY = 'dexpedition.digRoute';

/** Parcours proposé à l'ouverture : les zones du dernier choisi qui sont encore ouvertes. */
function initialRoute(ctx: GameContext, openTierIds: readonly string[]): string[] {
  const saved = readStoredJson(ROUTE_KEY);
  if (!Array.isArray(saved)) return [];
  const route = saved.filter(
    (id): id is string => typeof id === 'string' && isValidDigRoute(ctx, [id], openTierIds),
  );
  return isValidDigRoute(ctx, route, openTierIds) ? route : [];
}

/** Message d'un parcours qui passe par une zone fermée (sa condition), sinon null. */
function routeError(
  ctx: GameContext,
  route: readonly string[],
  openTierIds: readonly string[],
): string | null {
  if (isValidDigRoute(ctx, route, openTierIds)) return null;
  const closed = digRoute(ctx.balance.underground, route).find(
    (t) => !isValidDigRoute(ctx, [t.id], openTierIds),
  );
  if (!closed) return null;
  const condition = closed.unlock && unlockConditionText(ctx, closed.unlock);
  return `${closed.name} : zone encore fermée${condition ? ` (${condition})` : ''}.`;
}

/**
 * Durée voulue à l'ouverture : la dernière choisie, sinon la plus courte ; ramenée ensuite à un
 * arrêt de l'ascenseur selon l'équipe choisie.
 */
function initialMinutes(ctx: GameContext): number {
  const saved = readStoredJson(DURATION_KEY);
  return typeof saved === 'number' && Number.isFinite(saved)
    ? saved
    : ctx.balance.underground.minMinutes;
}

/**
 * Cadence de l'équipe, pour l'en-tête de la fenêtre : « un coup de pioche toutes les 1 h chacun »,
 * ou, si les talents la changent, la cadence de chaque groupe de Pokémon qui creusent au même
 * rythme (« toutes les 45 min 7 s pour Taupiqueur, toutes les 1 h pour Rhinocorne et Phanpy »).
 */
function cadenceText(
  ctx: GameContext,
  members: readonly AbilityHolder[],
  rates: readonly number[],
): string {
  const every = (rate: number) => {
    const step = strokeMinutes(ctx, rate);
    return Number.isFinite(step) ? `toutes les ${formatDuration(step)}` : 'jamais';
  };
  const distinct = [...new Set(rates)];
  if (distinct.length <= 1) return `un coup de pioche ${every(distinct[0] ?? 0)} chacun`;
  const groups = distinct.map((rate) => {
    const names = members
      .filter((_, i) => rates[i] === rate)
      .map((p) => speciesName(ctx, p.speciesId, p.formId));
    const list =
      names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names.at(-1)}` : names[0];
    return `${every(rate)} pour ${list}`;
  });
  return `un coup de pioche ${groups.join(', ')}`;
}

/** État de la fenêtre : équipe, parcours, durée, aperçu du butin et départ. */
function useDigDialog(ctx: GameContext, openTierIds: readonly string[], onClose: () => void) {
  const queryClient = useQueryClient();
  const settings = ctx.balance.underground;
  const type = settings.requiredType;
  const site: ExpeditionSite = {
    regionId: null,
    minPower: 0,
    requiredTypes: [],
    affinityTypes: [type],
  };
  const picker = useTeamPicker(ctx, site, undefined, { onlyTypes: [type] });
  // Durée voulue ; la durée retenue est l'arrêt de l'ascenseur le plus proche, qui change avec
  // la cadence de l'équipe choisie.
  const [wanted, setMinutes] = useState(() => initialMinutes(ctx));
  const [route, setRoute] = useState(() => initialRoute(ctx, openTierIds));
  const members = picker.members;
  const env: AbilityEnv = { activity: 'underground', team: members };
  // Aperçu des bonus que le serveur figera au départ (cadence, descente, fouille gardée).
  const bonuses = digBonuses(ctx, members);
  const stops = digStops(ctx, bonuses.rates);
  const minutes = nearestStop(stops, wanted);
  const power = teamPower(ctx, members);
  const errors = members.some((p) => !canDig(ctx, p))
    ? [`Seuls les Pokémon de type ${typeLabel(type)} creusent.`]
    : [];
  const closedZone = routeError(ctx, route, openTierIds);
  const start = useMutation({
    mutationFn: () => startDig({ pokemonIds: picker.team, minutes, route }),
    onSuccess: () => {
      writeStoredJson(DURATION_KEY, minutes);
      writeStoredJson(ROUTE_KEY, route);
      // Fermer avant le rechargement : les Pokémon envoyés deviennent « occupés ».
      onClose();
      return refreshAfterDigStart(queryClient);
    },
  });
  return {
    settings,
    site,
    picker,
    minutes,
    setMinutes,
    stops,
    route,
    setRoute,
    closedZone,
    members,
    env,
    bonuses,
    power,
    errors,
    start,
  };
}

/**
 * Fenêtre de départ d'une fouille : ferme dès que les Pokémon sont partis. Mémorisée : l'onglet qui
 * l'ouvre se redessine à chaque seconde (comptes à rebours).
 */
export const DigDialog = memo(function DigDialog({
  ctx,
  openTierIds,
  onClose,
}: {
  ctx: GameContext;
  /** Zones ouvertes au joueur (conditions remplies). */
  openTierIds: readonly string[];
  onClose: () => void;
}) {
  const d = useDigDialog(ctx, openTierIds, onClose);
  const { settings, site, picker, minutes, setMinutes, members, env, bonuses, power, errors } = d;
  const type = settings.requiredType;
  return (
    <Modal open onClose={onClose} wide="2xl" className="p-3 sm:p-5">
      <div className="pr-9">
        <h2 className="pixel-label text-xs text-title uppercase">Envoyer creuser</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Jusqu’à {settings.maxTeamSize} Pokémon de type {typeLabel(type)},{' '}
          <b className="font-semibold text-slate-700 dark:text-slate-200">
            {cadenceText(ctx, members, bonuses.rates)}
          </b>
          , dans la zone où ils se trouvent. Choisis une zone par palier, puis fais descendre
          l’ascenseur : il s’arrête à chaque coup de pioche, et plus la fouille est longue, plus ils
          vont profond.{' '}
          {bonuses.keepOnRecall
            ? 'Grâce au talent de l’un d’eux, rappelés avant la fin, ils rapportent ce qu’ils ont déjà trouvé.'
            : 'Rappelés avant la fin, ils rentrent sans rien.'}
        </p>
      </div>
      {/* Toute la largeur sur téléphone, la moitié centrée sur grand écran ; collé en haut quand la
          fenêtre défile : on part d'où on veut.
          Opaque même désactivé (teinte pâle) : le contenu qui défile dessous ne se voit pas au
          travers. */}
      <button
        className="btn-primary sticky top-2 z-20 mx-auto mt-3 flex w-full border-0 py-3 sm:w-1/2 disabled:bg-[#9cc3dd] disabled:text-[#10203a]/55 disabled:opacity-100 dark:disabled:bg-[#2f5574] dark:disabled:text-white/50"
        disabled={members.length === 0 || errors.length > 0 || !!d.closedZone || d.start.isPending}
        onClick={() => d.start.mutate()}
      >
        {d.start.isPending ? 'Départ…' : 'Envoyer creuser'}
      </button>
      {d.closedZone && <p className="mt-2 text-sm text-red-600">{d.closedZone}</p>}
      {d.start.error && <p className="mt-2 text-sm text-red-600">{errorText(d.start.error)}</p>}

      <TeamSection
        ctx={ctx}
        title="Souterrains"
        env={env}
        members={members}
        xp={0}
        maxTeamSize={settings.maxTeamSize}
        onAutoSelect={() => picker.autoSelect(settings.maxTeamSize)}
      >
        {(close) => (
          <TeamPicker
            ctx={ctx}
            zone={site}
            picker={picker}
            power={power}
            maxTeamSize={settings.maxTeamSize}
            abilityEnv={env}
            errors={errors}
            onDone={close}
            affinityHint={`Type ${typeLabel(type)}`}
          />
        )}
      </TeamSection>

      <DurationAndLoot
        ctx={ctx}
        minutes={minutes}
        onChange={setMinutes}
        bonuses={bonuses}
        stops={d.stops}
        team={members.length}
        openTierIds={openTierIds}
        route={d.route}
        onRouteChange={d.setRoute}
      />
    </Modal>
  );
});

/**
 * Parcours, durée de la fouille et trouvailles possibles (`DigShaft`) : chaque palier dit combien
 * de coups de pioche y seront donnés, et chaque objet porte la chance de le trouver au moins une
 * fois (0 % tant qu'aucun Pokémon n'est choisi, ou si la fouille s'arrête avant sa zone). Les
 * paliers et les coups de pioche tiennent compte des talents de l'équipe (`bonuses`).
 */
function DurationAndLoot({
  ctx,
  minutes,
  onChange,
  bonuses,
  stops,
  team,
  openTierIds,
  route,
  onRouteChange,
}: {
  ctx: GameContext;
  minutes: number;
  onChange: (minutes: number) => void;
  /** Bonus des talents des Pokémon choisis. */
  bonuses: DigBonuses;
  /** Arrêts de l'ascenseur (`digStops`). */
  stops: readonly number[];
  /** Pokémon choisis. */
  team: number;
  openTierIds: readonly string[];
  /** Parcours choisi : une zone par palier. */
  route: readonly string[];
  onRouteChange: (route: string[]) => void;
}) {
  const digs = digCount(ctx, minutes, bonuses);
  const perZone = zoneDigCounts(ctx, minutes, bonuses, route);
  const chances = new Map(
    digPreview(ctx, minutes, bonuses, openTierIds, route).flatMap(({ tier, items }) =>
      items.map((i) => [`${tier.id}/${i.itemId}`, i.probability] as const),
    ),
  );
  return (
    <div className="mt-3">
      <DigShaft
        ctx={ctx}
        openTierIds={openTierIds}
        minutes={minutes}
        onChange={onChange}
        descent={bonuses.descent}
        stops={stops}
        route={route}
        onRouteChange={onRouteChange}
        digs={team > 0 ? perZone : null}
        summary={
          <>
            <b className="font-semibold text-slate-700 dark:text-slate-200">
              {formatDuration(minutes)}
            </b>
            {digs > 0 ? `, ${plural(digs, 'coup')} de pioche` : ', choisis tes Pokémon'}
          </>
        }
        itemDetail={(tier, itemId) => {
          const chance = chances.get(`${tier.id}/${itemId}`);
          return (
            chance !== undefined && (
              <span className="ml-auto shrink-0 font-mono text-slate-500">
                {formatChance(chance)}
              </span>
            )
          );
        }}
      />
    </div>
  );
}
