import type { GameContext } from '@poke/game-core';
import type { ArenaBattleDto, ClaimArenaBattleResponse } from '@poke/shared';
import { PokemonSprite, ViewTabs } from '../../components/ui';
import { COMBAT_API, keys } from '../../lib/queries';
import { CombatWindow, OngoingCombatBanner } from '../common/CombatWindow';
import { DungeonCombat } from '../common/DungeonCombat';
import { ArenaResult } from './ArenaResult';
import { ChallengePanel } from './ChallengePanel';
import { LaunchArenaDialog } from './LaunchArenaDialog';
import { MyArenaPanel } from './MyArenaPanel';
import { formatRenown } from './arenaTexts';
import { useArenasPage } from './useArenasPage';
import type { ArenaView, ArenasModel } from './useArenasPage';

/**
 * Onglet « Arènes » : ses renommées et ses Points Combat, puis deux vues : son arène (équipe,
 * ouverture, journal des défenses) et les arènes des autres joueurs à défier ; le combat d'arène
 * en cours, son départ et son résultat.
 */
export function ArenasPage({ ctx }: { ctx: GameContext }) {
  const m = useArenasPage(ctx);
  const { active, view } = m;
  const unseen = m.data?.arena?.unseenDefenses ?? 0;
  return (
    <div className="space-y-4">
      {active && !m.combatOpen && (
        <OngoingCombatBanner
          title={m.activeTitle}
          portrait={
            active.setup.enemies[0] && (
              <PokemonSprite
                speciesId={active.setup.enemies[0].speciesId}
                formId={active.setup.enemies[0].formId}
                shiny={active.setup.enemies[0].isShiny}
                size={72}
              />
            )
          }
          over={m.overBattle === active.id}
          claiming={m.claimBattle === active.id}
          onShow={() => {
            if (m.overBattle === active.id) m.setClaimBattle(active.id);
            else m.showCombat(true);
          }}
        />
      )}
      <Ratings m={m} />
      <ViewTabs<ArenaView>
        tabs={[
          { id: 'challenge', label: 'Défier une arène' },
          {
            id: 'mine',
            label: (
              <>
                Mon arène
                {unseen > 0 && (
                  <span
                    className="h-2 w-2 rounded-full bg-amber-400 ring-2 ring-ink"
                    title="Nouveaux combats dans ton arène"
                  />
                )}
              </>
            ),
          },
        ]}
        selected={view}
        onSelect={m.setView}
      />
      {view === 'mine' ? <MyArenaPanel m={m} /> : <ChallengePanel m={m} />}
      <ArenaDialogs m={m} />
    </div>
  );
}

/** Renommées de champion et de dresseur, et Points Combat. */
function Ratings({ m }: { m: ArenasModel }) {
  const ratings = m.data?.ratings;
  const tiles = [
    {
      label: 'Renommée de champion',
      value: ratings ? formatRenown(ratings.championRenown) : '…',
      hint: 'Gagnée quand ton arène repousse un challenger, perdue quand elle tombe.',
    },
    {
      label: 'Renommée de dresseur',
      value: ratings ? formatRenown(ratings.trainerRenown) : '…',
      hint: 'Gagnée en battant l’arène d’un autre dresseur, perdue en y échouant.',
    },
    {
      label: 'Points Combat',
      value: ratings ? `${ratings.battlePoints.toLocaleString('fr-FR')} PC` : '…',
      hint: 'Gagnés en battant une arène ; à dépenser dans la boutique de combat.',
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {tiles.map((t) => (
        <div key={t.label} className="card p-3" title={t.hint}>
          <p className="pixel-label text-[9px] text-slate-500 dark:text-slate-400">{t.label}</p>
          <p className="mt-1 font-pixel text-lg">{t.value}</p>
        </div>
      ))}
    </div>
  );
}

/** Fenêtres de l'onglet : combat en cours, départ d'un combat, résultat. */
function ArenaDialogs({ m }: { m: ArenasModel }) {
  const { ctx, active } = m;
  return (
    <>
      {active && (
        <CombatWindow open={m.combatOpen} onClose={() => m.showCombat(false)}>
          <DungeonCombat<ArenaBattleDto, ClaimArenaBattleResponse>
            key={active.id}
            ctx={ctx}
            title={m.activeTitle}
            apiBase={COMBAT_API.arenas}
            queryKey={keys.arenas}
            run={active}
            offsetMs={m.offset}
            visible={m.combatOpen}
            onHide={() => m.showCombat(false)}
            claimRequested={m.claimBattle === active.id}
            onOver={m.markOver}
            onClaimError={() => {
              m.setClaimBattle(null);
              m.showCombat(true);
            }}
            onFinished={(data) => {
              m.setClaimBattle(null);
              m.setResult({ battle: data.battle, ratings: data.ratings });
            }}
          />
        </CombatWindow>
      )}
      {m.launch && (
        <LaunchArenaDialog ctx={ctx} arena={m.launch} onClose={() => m.setLaunch(null)} />
      )}
      <ArenaResult
        ctx={ctx}
        battle={m.shownResult?.battle ?? null}
        ratings={m.shownResult?.ratings ?? null}
        onClose={m.closeResult}
      />
    </>
  );
}
