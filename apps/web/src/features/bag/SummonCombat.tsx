/**
 * Invocations depuis le sac : un objet d'invocation (Clé de Voûte) lance un combat contre son
 * Pokémon, réglé comme un combat légendaire. Ce fichier tient l'état (combat en cours, Pokémon
 * vaincu qui attend la Ball), le bandeau et les fenêtres : départ, combat, capture, défaite.
 */
import { useCallback, useState } from 'react';
import type { GameContext } from '@poke/game-core';
import { summonTarget } from '@poke/game-core';
import type { ClaimLegendaryBattleResponse, LegendaryBattleDto } from '@poke/shared';
import { PokemonSprite } from '../../components/ui';
import { COMBAT_API, keys, serverOffset, useLegendaryBattles } from '../../lib/queries';
import { itemName, speciesName } from '../../lib/labels';
import { CombatWindow, OngoingCombatBanner, useCombatWindow } from '../common/CombatWindow';
import { DungeonCombat } from '../common/DungeonCombat';
import {
  LaunchLegendaryDialog,
  LegendaryCaptureDialog,
  LegendaryDefeatDialog,
} from '../quests/LegendaryViews';

/** Pokémon invoqué vaincu qui attend la Ball. */
interface PendingSummon {
  battleId: string;
  itemId: string;
  isShiny: boolean;
}

/**
 * État des invocations du joueur : combat d'invocation en cours, Pokémon vaincus en attente de
 * Ball, fenêtres ouvertes. `canSummon` dit si un objet peut servir maintenant.
 */
export function useSummons(ctx: GameContext) {
  const legendary = useLegendaryBattles();
  // Un seul combat légendaire à la fois, de quête ou d'invocation.
  const anyActive = legendary.data?.active ?? null;
  const active = anyActive?.summonItemId ? anyActive : null;
  const activeId = active?.id ?? null;
  const { open: combatOpen, show: showCombat } = useCombatWindow('summon-combat-hidden', activeId);
  const [overBattle, setOverBattle] = useState<string | null>(null);
  const [claimBattle, setClaimBattle] = useState<string | null>(null);
  const markOver = useCallback(() => setOverBattle(activeId), [activeId]);
  const [launching, setLaunching] = useState<string | null>(null);
  const [capture, setCapture] = useState<PendingSummon | null>(null);
  const [defeat, setDefeat] = useState<LegendaryBattleDto | null>(null);
  const offsetMs = serverOffset(legendary.data, legendary.dataUpdatedAt);
  const summons = legendary.data?.summons ?? [];
  const pending: PendingSummon[] = summons.flatMap((s) =>
    s.pendingCapture
      ? [{ battleId: s.pendingCapture.id, itemId: s.itemId, isShiny: s.pendingCapture.isShiny }]
      : [],
  );
  const activeTarget = active?.summonItemId ? summonTarget(ctx, active.summonItemId) : undefined;
  const activeTitle = activeTarget
    ? `Invocation : ${speciesName(ctx, activeTarget.speciesId, activeTarget.formId)}`
    : 'Invocation';
  /** Raison pour laquelle l'objet ne peut pas servir maintenant ; null = utilisable. */
  const blockedReason = (itemId: string): string | null =>
    anyActive
      ? 'Un combat légendaire est déjà en cours'
      : pending.some((p) => p.itemId === itemId)
        ? 'Lance d’abord ta Ball sur le Pokémon vaincu'
        : null;
  return {
    ctx,
    active,
    activeTitle,
    activeTarget,
    combatOpen,
    showCombat,
    overBattle,
    claimBattle,
    setClaimBattle,
    markOver,
    launching,
    setLaunching,
    capture,
    setCapture,
    defeat,
    setDefeat,
    offsetMs,
    pending,
    attempts: (itemId: string) => summons.find((s) => s.itemId === itemId)?.attempts ?? 0,
    blockedReason,
  };
}

/** Ce qu'affiche `SummonPanel`. */
export type SummonsModel = ReturnType<typeof useSummons>;

/**
 * Haut du sac : combat d'invocation en cours (bandeau) et Pokémon vaincus qui attendent la Ball,
 * puis les fenêtres des invocations.
 */
export function SummonPanel({ m }: { m: SummonsModel }) {
  const { ctx, active, activeTitle, activeTarget, overBattle, claimBattle } = m;
  return (
    <>
      {active && !m.combatOpen && (
        <OngoingCombatBanner
          title={activeTitle}
          portrait={
            activeTarget && (
              <PokemonSprite
                speciesId={activeTarget.speciesId}
                formId={activeTarget.formId}
                shiny={active.isShiny}
                size={72}
              />
            )
          }
          over={overBattle === active.id}
          claiming={claimBattle === active.id}
          onShow={() => {
            if (overBattle === active.id) m.setClaimBattle(active.id);
            else m.showCombat(true);
          }}
        />
      )}
      {m.pending.map((p) => {
        const target = summonTarget(ctx, p.itemId);
        if (!target) return null;
        return (
          <div key={p.battleId} className="card flex flex-wrap items-center gap-3 p-3">
            <span className="sprite-well size-14 shrink-0 overflow-hidden">
              <PokemonSprite
                speciesId={target.speciesId}
                formId={target.formId}
                shiny={p.isShiny}
                size={52}
              />
            </span>
            <p className="min-w-0 flex-1 text-sm">
              <span className="font-semibold">
                {speciesName(ctx, target.speciesId, target.formId)}
              </span>{' '}
              (invoqué par la {itemName(ctx, p.itemId)}) est vaincu : il attend ta Ball.
            </p>
            <button className="btn-primary" onClick={() => m.setCapture(p)}>
              Lancer une Ball
            </button>
          </div>
        );
      })}
      <SummonDialogs m={m} />
    </>
  );
}

/** Fenêtres des invocations : départ, combat en cours, capture, défaite. */
function SummonDialogs({ m }: { m: SummonsModel }) {
  const { ctx, active, launching, capture, defeat } = m;
  const launchTarget = launching ? summonTarget(ctx, launching) : undefined;
  const captureTarget = capture ? summonTarget(ctx, capture.itemId) : undefined;

  function finished({ battle }: ClaimLegendaryBattleResponse) {
    m.setClaimBattle(null);
    if (battle.outcome === 'win' && battle.summonItemId) {
      m.setCapture({
        battleId: battle.id,
        itemId: battle.summonItemId,
        isShiny: battle.isShiny,
      });
    } else {
      m.setDefeat(battle);
    }
  }

  return (
    <>
      {active && (
        <CombatWindow open={m.combatOpen} onClose={() => m.showCombat(false)}>
          <DungeonCombat<LegendaryBattleDto, ClaimLegendaryBattleResponse>
            key={active.id}
            ctx={ctx}
            title={m.activeTitle}
            apiBase={COMBAT_API.legendary}
            queryKey={keys.legendaryBattles}
            bossLast
            run={active}
            offsetMs={m.offsetMs}
            visible={m.combatOpen}
            onHide={() => m.showCombat(false)}
            claimRequested={m.claimBattle === active.id}
            onOver={m.markOver}
            onClaimError={() => {
              m.setClaimBattle(null);
              m.showCombat(true);
            }}
            onFinished={finished}
          />
        </CombatWindow>
      )}
      {launching && launchTarget && (
        <LaunchLegendaryDialog
          ctx={ctx}
          source={{ kind: 'summon', itemId: launching }}
          target={launchTarget}
          attempts={m.attempts(launching)}
          onClose={() => m.setLaunching(null)}
        />
      )}
      {capture && captureTarget && (
        <LegendaryCaptureDialog
          ctx={ctx}
          source={{ kind: 'summon', itemId: capture.itemId }}
          battleId={capture.battleId}
          target={captureTarget}
          isShiny={capture.isShiny}
          onClose={() => m.setCapture(null)}
        />
      )}
      <LegendaryDefeatDialog ctx={ctx} battle={defeat} onClose={() => m.setDefeat(null)} />
    </>
  );
}
