/**
 * Choix d'une équipe d'arène, commun au départ d'un défi et à l'équipe de son arène : Pokémon
 * dans l'ordre, attaque de chacun, règles (taille, une Méga, attaques valides).
 */
import { useState } from 'react';
import { checkArenaTeam, pokemonPower } from '@poke/game-core';
import type { AbilityEnv, DungeonMove, ExpeditionSite, GameContext } from '@poke/game-core';
import type { PokemonDto } from '@poke/shared';
import { useNow } from '../../components/ui';
import { usePokemon, useTags, useTeams } from '../../lib/queries';
import { combatMove } from '../common/CombatTeamOrder';
import { TeamPicker } from '../common/TeamPicker';
import { TeamSection } from '../common/TeamSection';
import { useTeamPickerOver } from '../common/teamPicker/useTeamPicker';
import { ruleText } from '../battles/launch/useLaunchBattle';

/** Lieu sans règle : aucune région, aucun type exigé, aucune affinité (équipe adverse secrète). */
const ANYWHERE: ExpeditionSite = {
  regionId: null,
  minPower: 0,
  requiredTypes: [],
  affinityTypes: [],
};

/**
 * Équipe d'arène en cours de choix. `reserved` : Pokémon qui défendent déjà son arène, proposés
 * comme s'ils étaient libres (ils restent admis dans l'équipe de son arène).
 */
export function useArenaTeam(
  ctx: GameContext,
  initialTeam: readonly string[] = [],
  reserved = initialTeam,
) {
  const all = usePokemon().data ?? [];
  const mine = new Set(reserved);
  const pokemon = all.map((p): PokemonDto =>
    mine.has(p.id) ? { ...p, busy: false, activity: null } : p,
  );
  const picker = useTeamPickerOver(
    ctx,
    ANYWHERE,
    pokemon,
    useTags().data ?? [],
    useTeams().data ?? [],
    () => [...initialTeam],
  );
  const [moves, setMoves] = useState<Record<string, DungeonMove>>({});
  const now = useNow(10_000);
  const members = picker.members;
  const withMoves = members.map((p) => ({ ...p, move: combatMove(ctx, p, moves) }));
  const errors = checkArenaTeam(ctx, withMoves);
  const env: AbilityEnv = {
    activity: 'battle',
    team: members,
    opponentTypes: [],
    hour: new Date(now).getHours(),
  };
  const power = members.reduce(
    (sum, p) => sum + pokemonPower(ctx.species(p.speciesId, p.formId)!, p),
    0,
  );
  return { ctx, picker, moves, setMoves, members, withMoves, errors, env, power };
}

/** Équipe d'arène choisie, et de quoi la changer. */
export type ArenaTeamModel = ReturnType<typeof useArenaTeam>;

/** Récapitulatif de l'équipe et fenêtre de son choix (ordre et attaques compris). */
export function ArenaTeamBlock({ t, title }: { t: ArenaTeamModel; title: string }) {
  const { ctx, picker, members, env, power, errors, moves, setMoves } = t;
  const maxTeamSize = ctx.balance.arenas.maxTeamSize;
  return (
    <TeamSection
      ctx={ctx}
      title={title}
      env={env}
      members={members}
      xp={0}
      maxTeamSize={maxTeamSize}
      power={power}
      onAutoSelect={() => picker.autoSelect(maxTeamSize)}
    >
      {(close) => (
        <TeamPicker
          ctx={ctx}
          zone={ANYWHERE}
          picker={picker}
          power={power}
          maxTeamSize={maxTeamSize}
          statSort
          abilityEnv={env}
          errors={errors.map(ruleText)}
          onDone={close}
          combat={{ moves, setMoves, targets: [] }}
        />
      )}
    </TeamSection>
  );
}
