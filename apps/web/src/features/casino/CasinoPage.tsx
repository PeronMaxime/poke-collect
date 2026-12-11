/**
 * Onglet « Casino » : jetons du joueur (offerts à la première visite, puis achetés), et deux vues :
 * la machine à sous, puis le guichet des jetons avec la boutique de lots payés en jetons (objets
 * au sac, Pokémon au PC).
 */
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { CasinoPrize } from '@poke/content';
import { coinsPrice } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { CasinoResponse, ClaimPrizeResponse } from '@poke/shared';
import { PokemonSprite, ViewTabs } from '../../components/ui';
import {
  PROGRESS_KEYS,
  buyCasinoCoins,
  claimCasinoPrize,
  claimWelcomeCoins,
  keys,
  refresh,
  useCasino,
} from '../../lib/queries';
import {
  errorText,
  formatCoins,
  formatMoney,
  itemIcon,
  itemName,
  speciesName,
} from '../../lib/labels';
import { BuildingSection, Notice } from '../buildings/BuildingParts';
import { HatchReveal } from '../daycare/HatchReveal';
import { SlotMachine } from './SlotMachine';
import { CoinIcon } from './SlotSymbolIcon';
import { useSlotMachine } from './useSlotMachine';

/** Quantités proposées à l'achat de jetons. */
const COIN_PACKS = [10, 50, 100, 500];

/** Vues de l'onglet : la machine à sous, ou le guichet et les lots. */
const VIEWS = [
  { id: 'slots', label: 'Machine à sous' },
  { id: 'shop', label: 'Guichet et lots' },
] as const;

type CasinoView = (typeof VIEWS)[number]['id'];

/** État de l'onglet : jetons, achat, machine, échange de lots et Pokémon reçu. */
function useCasinoPage({ ctx }: { ctx: GameContext }) {
  const queryClient = useQueryClient();
  const casino = useCasino();
  const coins = casino.data?.coins ?? 0;
  const machine = useSlotMachine({ ctx, coins });
  const [view, setView] = useState<CasinoView>('slots');
  const [received, setReceived] = useState<ClaimPrizeResponse | null>(null);
  const patchCasino = (patch: Partial<CasinoResponse>) =>
    queryClient.setQueryData<CasinoResponse>(keys.casino, (old) =>
      old ? { ...old, ...patch } : old,
    );

  // Jetons de bienvenue : une seule fois, le solde renvoyé remplace celui du cache.
  const welcome = useMutation({
    mutationFn: () => claimWelcomeCoins(),
    onSuccess: (res) => queryClient.setQueryData<CasinoResponse>(keys.casino, res),
  });

  // Achat : jetons et argent (affiché aussi dans l'en-tête, `me`).
  const buy = useMutation({
    mutationFn: (quantity: number) => buyCasinoCoins(quantity),
    onSuccess: (res) => {
      patchCasino({ coins: res.coins, currency: res.currency });
      return refresh(queryClient, keys.me);
    },
  });
  // Lot : objets au sac, ou Pokémon au PC (Pokédex et quêtes aussi).
  const claim = useMutation({
    mutationFn: (prizeId: string) => claimCasinoPrize(prizeId),
    onSuccess: (res) => {
      patchCasino({ coins: res.coins });
      setReceived(res);
      return res.pokemon
        ? refresh(queryClient, keys.pokemon, ...PROGRESS_KEYS)
        : refresh(queryClient, keys.inventory);
    },
  });

  return {
    casino,
    coins: machine.pendingCoins ?? coins,
    currency: casino.data?.currency ?? 0,
    machine,
    view,
    setView,
    welcome,
    received,
    setReceived,
    buy,
    claim,
  };
}

/** Ce qu'affichent les pièces de `CasinoPage`. */
type CasinoPageModel = ReturnType<typeof useCasinoPage>;

/** Casino : machine à sous, ou guichet et lots échangés contre des jetons (une vue à la fois). */
export function CasinoPage({ ctx }: { ctx: GameContext }) {
  const m = useCasinoPage({ ctx });
  if (m.casino.error) return <Notice tone="bad">{errorText(m.casino.error)}</Notice>;
  if (!m.casino.data) return <p className="text-slate-600 dark:text-slate-300">Chargement…</p>;
  const pokemonReceived = m.received?.pokemon;
  return (
    <div className="space-y-5">
      <ViewTabs tabs={VIEWS} selected={m.view} onSelect={m.setView} />
      {m.view === 'slots' ? <SlotsView ctx={ctx} m={m} /> : <ShopView ctx={ctx} m={m} />}
      <HatchReveal
        ctx={ctx}
        kind="prize"
        data={m.received && pokemonReceived ? { ...m.received, hatched: [pokemonReceived] } : null}
        onClose={() => m.setReceived(null)}
      />
    </div>
  );
}

/**
 * Solde de jetons, en compteur d'en-tête de section : en bloc flex à la hauteur de ligne du
 * compteur, pour que le nombre soit centré verticalement sur l'icône (et non posé sur sa ligne de base).
 */
function CoinCount({ coins }: { coins: number }) {
  return (
    <span className="flex min-h-[1.15rem] items-center justify-center gap-1 leading-none">
      <CoinIcon size={16} />
      {coins.toLocaleString('fr-FR')}
    </span>
  );
}

/** Vue « Machine à sous » : jetons de bienvenue et machine. */
function SlotsView({ ctx, m }: { ctx: GameContext; m: CasinoPageModel }) {
  return (
    <BuildingSection
      id="casino.slots"
      title="Casino"
      label="la machine à sous"
      count={<CoinCount coins={m.coins} />}
      countTitle="Jetons"
      intro={
        <>
          Mise des jetons et aligne trois symboles identiques sur une ligne : en haut, au milieu, en
          bas ou en diagonale. Trois 7 alignés, c’est le jackpot !
        </>
      }
    >
      <WelcomeCoins m={m} />
      <SlotMachine ctx={ctx} m={m.machine} coins={m.coins} />
    </BuildingSection>
  );
}

/** Vue « Guichet et lots » : achat de jetons, puis boutique des lots. */
function ShopView({ ctx, m }: { ctx: GameContext; m: CasinoPageModel }) {
  return (
    <>
      <CoinCounter ctx={ctx} m={m} />
      <PrizeShop ctx={ctx} m={m} />
    </>
  );
}

/** Jetons de bienvenue à récupérer, puis le message de bienvenue juste après. */
function WelcomeCoins({ m }: { m: CasinoPageModel }) {
  const pending = m.casino.data?.welcomeCoins ?? 0;
  if (m.welcome.error) return <Notice tone="bad">{errorText(m.welcome.error)}</Notice>;
  if (m.welcome.isSuccess) {
    return <Notice tone="ok">Bienvenue au casino ! Bonne chance.</Notice>;
  }
  if (pending === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-[#3d3416] dark:text-[#f8d878]">
      <CoinIcon size={24} />
      <span className="flex-1">
        Bienvenue au casino ! La maison t’offre {formatCoins(pending)} pour commencer.
      </span>
      <button
        className="btn-primary"
        disabled={m.welcome.isPending}
        onClick={() => m.welcome.mutate()}
      >
        Récupérer mes jetons
      </button>
    </div>
  );
}

/** Guichet : jetons achetés avec des Poké Dollars, par paquets. */
function CoinCounter({ ctx, m }: { ctx: GameContext; m: CasinoPageModel }) {
  const settings = ctx.balance.casino;
  return (
    <BuildingSection
      id="casino.counter"
      title="Guichet"
      label="le guichet des jetons"
      count={<CoinCount coins={m.coins} />}
      countTitle="Jetons"
      intro={<>Un jeton coûte {formatMoney(settings.coinPrice)}. Les jetons ne se revendent pas.</>}
    >
      {m.buy.error && <Notice tone="bad">{errorText(m.buy.error)}</Notice>}
      <div className="flex flex-wrap items-center gap-2">
        {COIN_PACKS.map((quantity) => {
          const price = coinsPrice(settings, quantity);
          return (
            <button
              key={quantity}
              className="btn-ghost flex items-center gap-1.5"
              disabled={m.buy.isPending || m.currency < price}
              onClick={() => m.buy.mutate(quantity)}
            >
              <CoinIcon size={16} />
              {quantity} pour {formatMoney(price)}
            </button>
          );
        })}
        <span className="text-sm text-slate-500 dark:text-slate-400">
          Ton argent : {formatMoney(m.currency)}
        </span>
      </div>
    </BuildingSection>
  );
}

/** Boutique du casino : chaque lot, son prix en jetons et le bouton d'échange. */
function PrizeShop({ ctx, m }: { ctx: GameContext; m: CasinoPageModel }) {
  // Lots proposés au joueur seulement (ceux d'une région pas encore débloquée sont cachés).
  const offered = new Set(m.casino.data?.prizeIds);
  const prizes = ctx.balance.casino.prizes.filter((p) => offered.has(p.id));
  const itemReceived = m.received?.item;
  return (
    <BuildingSection id="casino.prizes" title="Lots" label="la boutique des lots">
      {m.claim.error && <Notice tone="bad">{errorText(m.claim.error)}</Notice>}
      {itemReceived && (
        <Notice tone="ok">
          {itemReceived.quantity} × {itemName(ctx, itemReceived.itemId)} ajouté au sac.
        </Notice>
      )}
      {prizes.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">Aucun lot pour l’instant.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11rem),1fr))] gap-3">
          {prizes.map((prize) => (
            <PrizeCard
              key={prize.id}
              ctx={ctx}
              prize={prize}
              affordable={m.coins >= prize.coins}
              busy={m.claim.isPending || m.machine.spinning}
              onClaim={() => m.claim.mutate(prize.id)}
            />
          ))}
        </div>
      )}
    </BuildingSection>
  );
}

/** Un lot : image, nom, prix en jetons, échange. */
function PrizeCard({
  ctx,
  prize,
  affordable,
  busy,
  onClaim,
}: {
  ctx: GameContext;
  prize: CasinoPrize;
  affordable: boolean;
  busy: boolean;
  onClaim: () => void;
}) {
  const { reward } = prize;
  const name =
    reward.type === 'item'
      ? `${reward.quantity > 1 ? `${reward.quantity} × ` : ''}${itemName(ctx, reward.itemId)}`
      : `${speciesName(ctx, reward.speciesId)} (N. ${reward.level})`;
  return (
    <div className="tile flex flex-col items-center gap-2 p-3 text-center">
      <div className="sprite-well size-20">
        {reward.type === 'item' ? (
          <img
            src={itemIcon(ctx, reward.itemId)}
            alt=""
            width={48}
            height={48}
            className="[image-rendering:pixelated]"
          />
        ) : (
          <PokemonSprite speciesId={reward.speciesId} size={72} />
        )}
      </div>
      <span className="text-sm font-bold">{name}</span>
      <span className="inline-flex items-center gap-1 font-mono text-sm">
        <CoinIcon size={14} />
        {prize.coins.toLocaleString('fr-FR')}
      </span>
      <button className="btn-primary w-full" disabled={!affordable || busy} onClick={onClaim}>
        Échanger
      </button>
    </div>
  );
}
