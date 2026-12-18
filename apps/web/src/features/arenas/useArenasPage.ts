/**
 * État de l'onglet « Arènes » : renommées, vue affichée (son arène ou les arènes à défier), combat
 * d'arène en cours et sa fenêtre, arène à défier, résultat à montrer.
 */
import { useCallback, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { GameContext } from '@poke/game-core';
import type { ArenaBattleDto, ArenaListEntryDto, ArenaRatingsDto } from '@poke/shared';
import { useNow } from '../../components/ui';
import { keys, markArenaBattleSeen, serverOffset, useArenas } from '../../lib/queries';
import { useCombatWindow } from '../common/CombatWindow';

/** Au-delà, le résultat d'un combat réclamé en l'absence du joueur n'est plus montré. */
const RESULT_MAX_AGE_MS = 3 * 24 * 3600_000;

/** Vues de l'onglet. */
export type ArenaView = 'mine' | 'challenge';

/** Résultat à montrer : le combat, et les renommées après lui (inconnues s'il a été réglé seul). */
interface ShownResult {
  battle: ArenaBattleDto;
  ratings: ArenaRatingsDto | null;
}

/** Tout ce qu'affiche l'onglet. */
export function useArenasPage(ctx: GameContext) {
  const queryClient = useQueryClient();
  const arenas = useArenas();
  const now = useNow();
  const [view, setView] = useState<ArenaView>('challenge');
  const [launch, setLaunch] = useState<ArenaListEntryDto | null>(null);
  const [result, setResult] = useState<ShownResult | null>(null);
  const [seen, setSeen] = useState<string | null>(null);
  const [overBattle, setOverBattle] = useState<string | null>(null);
  const [claimBattle, setClaimBattle] = useState<string | null>(null);

  const offset = serverOffset(arenas.data, arenas.dataUpdatedAt);
  const serverNow = now + offset;
  const active = arenas.data?.active ?? null;
  const last = arenas.data?.last ?? null;
  const activeId = active?.id ?? null;
  const { open: combatOpen, show: showCombat } = useCombatWindow('arena-combat-hidden', activeId);
  const markOver = useCallback(() => setOverBattle(activeId), [activeId]);
  const activeTitle = active ? `Arène de ${active.championName}` : 'Combat d’arène';

  // Combat réglé en l'absence du joueur : son résultat reste affiché jusqu'à ce qu'il le ferme.
  const unseen =
    !active &&
    !result &&
    last?.result &&
    !last.resultSeenAt &&
    last.id !== seen &&
    last.claimedAt &&
    serverNow - Date.parse(last.claimedAt) < RESULT_MAX_AGE_MS
      ? last
      : null;
  const shownResult = result ?? (unseen ? { battle: unseen, ratings: null } : null);

  function closeResult() {
    if (shownResult) {
      const id = shownResult.battle.id;
      setSeen(id);
      markArenaBattleSeen(id)
        .then(() => queryClient.invalidateQueries({ queryKey: keys.arenas }))
        .catch(() => {
          // Échec : le résultat pourra s'afficher de nouveau au prochain passage.
        });
    }
    setResult(null);
  }

  return {
    ctx,
    data: arenas.data,
    view,
    setView,
    serverNow,
    offset,
    active,
    activeTitle,
    combatOpen,
    showCombat,
    markOver,
    overBattle,
    claimBattle,
    setClaimBattle,
    launch,
    setLaunch,
    setResult,
    shownResult,
    closeResult,
  };
}

/** Ce que reçoivent les pièces de l'onglet. */
export type ArenasModel = ReturnType<typeof useArenasPage>;
