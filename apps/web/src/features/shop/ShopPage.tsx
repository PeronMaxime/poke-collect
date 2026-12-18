/**
 * Onglet « Boutique » : achats (limites par jour, semaine ou au total), vente d'objets du sac et
 * reçu d'achat.
 */
import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'motion/react';
import type { ShopEntry } from '@poke/content';
import { isTabUnlocked, maxPurchasableLots, purchaseGift } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { PurchaseResponse, SellResponse, ShopEntryStatusDto } from '@poke/shared';
import { Modal, useNow, ViewTabs } from '../../components/ui';
import { useShopLink } from './shopLink';
import {
  keys,
  markShopSeen,
  purchase,
  sellItem,
  serverOffset,
  useInventory,
  usePlayerProgress,
  useShop,
} from '../../lib/queries';
import {
  RARITY_LABELS,
  RARITY_STYLES,
  effectText,
  errorText,
  formatMoney,
  itemIcon,
  itemName,
  unlockConditionText,
} from '../../lib/labels';

const PERIOD_LABELS = { total: 'au total', day: 'par jour', week: 'par semaine' } as const;

/** Attente lisible : « 6 j 23 h », « 3 h 12 min », « 4 min ». */
function formatWait(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / 60_000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return h ? `${d} j ${h} h` : `${d} j`;
  if (h > 0) return m ? `${h} h ${m} min` : `${h} h`;
  return `${m} min`;
}

/** Onglet de revente, à côté des catégories d'articles. */
const SELL_TAB = 'vendre';

/** Onglet des articles payés en Points Combat (gagnés dans les arènes). */
const COMBAT_TAB = 'combat';

/** L'onglet de la boutique de combat, parmi les catégories. */
const COMBAT_VIEW_TAB = {
  id: COMBAT_TAB,
  label: (
    <>
      <span aria-hidden className="grid h-5 w-5 place-items-center text-sm">
        ⚔️
      </span>
      Combat
    </>
  ),
};

/** Prix dans la monnaie de l'article : Poké Dollars, ou Points Combat. */
const formatPrice = (entry: Pick<ShopEntry, 'currency'>, amount: number) =>
  entry.currency === 'battlePoints' ? `${amount.toLocaleString('fr-FR')} PC` : formatMoney(amount);

const formatDay = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/** Onglet « Boutique » (voir l'en-tête du fichier). */
export function ShopPage({ ctx }: { ctx: GameContext }) {
  const queryClient = useQueryClient();
  const shop = useShop();
  const inventory = useInventory();
  const now = useNow(30_000);
  const [category, setCategory] = useState<string | null>(null);
  useShopLink((currency) => setCategory(currency === 'battlePoints' ? COMBAT_TAB : null));
  const [receipt, setReceipt] = useState<PurchaseResponse | null>(null);
  // La boutique de combat s'ouvre avec les arènes.
  const combatOpen = isTabUnlocked(ctx, 'arenas', usePlayerProgress());

  // Les nouveautés restent mises en avant pendant la visite, mais sont marquées comme vues.
  const fresh = useMemo(
    () => shop.data?.entries.filter((e) => e.isNew).map((e) => e.entryId) ?? [],
    [shop.data],
  );
  const [highlight, setHighlight] = useState<ReadonlySet<string>>(() => new Set(fresh));
  const [highlighted, setHighlighted] = useState(fresh);
  if (highlighted !== fresh) {
    setHighlighted(fresh);
    if (fresh.length > 0) setHighlight(new Set([...highlight, ...fresh]));
  }
  const { mutate: markSeen } = useMutation({
    mutationFn: (entryIds: string[]) => markShopSeen(entryIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.shop }),
  });
  useEffect(() => {
    if (fresh.length > 0) markSeen(fresh);
  }, [fresh, markSeen]);

  const buy = useMutation({
    mutationFn: (input: { entryId: string; lots: number }) => purchase(input),
    onSuccess: (data) => {
      setReceipt(data);
      return Promise.all(
        [
          keys.shop,
          keys.inventory,
          keys.me,
          keys.arenas,
          ...(data.farmPlots !== null ? [keys.farm, keys.progression] : []),
        ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      );
    },
  });

  if (shop.isPending) return <p className="text-sm text-slate-500">Chargement…</p>;
  if (!shop.data) return <p className="text-sm text-red-600">{errorText(shop.error)}</p>;

  const serverNow = now + serverOffset(shop.data, shop.dataUpdatedAt);
  const owned = new Map((inventory.data ?? []).map((i) => [i.itemId, i.quantity]));
  const statuses = shop.data.entries.flatMap((status) => {
    const entry = ctx.shopEntry(status.entryId);
    return entry ? [{ entry, status }] : [];
  });
  // Les articles en Points Combat ont leur propre onglet ; les catégories ne listent que les autres.
  const bought = statuses.filter((s) => s.entry.currency !== 'battlePoints');
  const combatShop = statuses.filter((s) => s.entry.currency === 'battlePoints');
  const categories = ctx.shopCategories.filter((c) =>
    bought.some((s) => s.entry.categoryId === c.id),
  );
  const selling = category === SELL_TAB;
  const combat = category === COMBAT_TAB;
  const current = categories.find((c) => c.id === category) ?? categories[0];
  const shown = combat ? combatShop : bought.filter((s) => s.entry.categoryId === current?.id);
  const balance = (entry: ShopEntry) =>
    entry.currency === 'battlePoints' ? shop.data.battlePoints : shop.data.currency;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ViewTabs
          className="min-w-0 flex-auto"
          tabs={[
            ...categories.map((c) => {
              const fresh = bought.some(
                (s) => s.entry.categoryId === c.id && highlight.has(s.entry.id),
              );
              const firstEntry = bought.find((s) => s.entry.categoryId === c.id)?.entry;
              return {
                id: c.id,
                label: (
                  <>
                    <img
                      src={c.icon ?? (firstEntry ? itemIcon(ctx, firstEntry.itemId) : '')}
                      alt=""
                      className="h-5 w-5 [image-rendering:pixelated]"
                    />
                    {c.name}
                    {fresh && (
                      <span
                        className="h-2 w-2 rounded-full bg-amber-400 ring-2 ring-ink"
                        title="Nouveau"
                      />
                    )}
                  </>
                ),
              };
            }),
            // La boutique de combat, dernière des catégories, une fois les arènes ouvertes.
            ...(combatOpen ? [COMBAT_VIEW_TAB] : []),
          ]}
          selected={selling ? '' : combat ? COMBAT_TAB : (current?.id ?? '')}
          onSelect={setCategory}
        />
        <SideTabs
          selling={selling}
          onSelect={setCategory}
          balance={
            combat
              ? `Points Combat : ${shop.data.battlePoints.toLocaleString('fr-FR')} PC`
              : `Solde : ${formatMoney(shop.data.currency)}`
          }
        />
      </div>

      {selling ? (
        <SellPanel ctx={ctx} />
      ) : combat && shown.length === 0 ? (
        <p className="text-sm text-slate-500">
          La boutique de combat n’a encore rien à te proposer. Gagne des Points Combat en battant
          les arènes des autres dresseurs : de nouveaux objets arriveront bientôt.
        </p>
      ) : !combat && !current ? (
        <p className="text-sm text-slate-500">La boutique n’a encore rien à te proposer.</p>
      ) : (
        <>
          {buy.error && <p className="text-sm text-red-600">{errorText(buy.error)}</p>}

          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {shown.map(({ entry, status }) => (
              <ShopEntryCard
                key={entry.id}
                ctx={ctx}
                entry={entry}
                status={status}
                isNew={highlight.has(entry.id)}
                owned={owned.get(entry.itemId) ?? 0}
                currency={balance(entry)}
                serverNow={serverNow}
                buying={buy.isPending && buy.variables?.entryId === entry.id}
                onBuy={(lots) => buy.mutate({ entryId: entry.id, lots })}
              />
            ))}
          </ul>
        </>
      )}

      <PurchaseReceipt ctx={ctx} receipt={receipt} onClose={() => setReceipt(null)} />
    </div>
  );
}

function ShopEntryCard({
  ctx,
  entry,
  status,
  isNew,
  owned,
  currency,
  serverNow,
  buying,
  onBuy,
}: {
  ctx: GameContext;
  entry: ShopEntry;
  status: ShopEntryStatusDto;
  isNew: boolean;
  owned: number;
  currency: number;
  serverNow: number;
  buying: boolean;
  onBuy: (lots: number) => void;
}) {
  const [lots, setLots] = useState(1);
  const item = ctx.item(entry.itemId);
  const locked = status.state === 'locked';
  const max = maxPurchasableLots(entry, status, currency);
  const chosen = Math.min(Math.max(1, lots), Math.max(1, max));
  const gift = purchaseGift(entry, entry.lotSize * chosen);
  const limit = entry.purchaseLimit;
  const { price } = status;

  return (
    <li
      className={`card relative flex flex-col gap-3 p-4 ${locked ? 'opacity-60' : ''} ${
        isNew ? 'ring-2 ring-amber-400' : ''
      }`}
    >
      {isNew && (
        <motion.span
          className="absolute -top-2 right-3 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-bold text-amber-950 shadow"
          initial={{ scale: 0, rotate: -12 }}
          animate={{ scale: 1, rotate: -6 }}
          transition={{ type: 'spring', stiffness: 400, damping: 12 }}
        >
          Nouveau !
        </motion.span>
      )}
      <div className="flex items-start gap-3">
        <img
          src={itemIcon(ctx, entry.itemId)}
          alt=""
          className={`h-12 w-12 shrink-0 [image-rendering:pixelated] ${locked ? 'grayscale' : ''}`}
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="font-semibold">
              {item?.name ?? entry.itemId}
              {entry.lotSize > 1 && (
                <span className="ml-1 text-sm font-normal text-slate-500">× {entry.lotSize}</span>
              )}
              {owned > 0 && (
                <span className="ml-1 text-xs font-normal text-slate-500">(sac : {owned})</span>
              )}
            </span>
            <span className="shrink-0 font-semibold">{formatPrice(entry, price)}</span>
          </p>
          {item && (
            <p className={`text-xs ${RARITY_STYLES[item.rarity]}`}>
              {RARITY_LABELS[item.rarity]}
              {item.effects.map((e) => ` · ${effectText(e)}`).join('')}
            </p>
          )}
          {entry.lotSize > 1 && (
            <p className="text-xs text-slate-500">
              soit {formatPrice(entry, Math.round(price / entry.lotSize))} l’unité
            </p>
          )}
          {item?.description && <p className="mt-1 text-xs text-slate-500">{item.description}</p>}
          {entry.gift && (
            <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <img src={itemIcon(ctx, entry.gift.itemId)} alt="" className="h-5 w-5" />
              {entry.gift.quantity} {itemName(ctx, entry.gift.itemId)} offerte
              {entry.gift.quantity > 1 && 's'} tous les {entry.gift.every} achetés d’un coup
            </p>
          )}
        </div>
      </div>

      {(limit || entry.availableUntil) && (
        <p className="flex flex-wrap gap-x-3 text-xs text-slate-500">
          {limit && (
            <span>
              Limite : {limit.lots} lot{limit.lots > 1 ? 's' : ''} {PERIOD_LABELS[limit.period]}
              {status.remainingLots !== null && status.state === 'available' && (
                <> (reste {status.remainingLots})</>
              )}
            </span>
          )}
          {entry.availableUntil && <span>Jusqu’au {formatDay(entry.availableUntil)}</span>}
        </p>
      )}

      <div className="mt-auto">
        {locked ? (
          <p className="text-center text-sm text-slate-500">
            🔒 {unlockConditionText(ctx, entry.unlock) ?? 'Verrouillé'}
          </p>
        ) : status.state === 'soldOut' ? (
          <p className="text-center text-sm text-slate-500">
            {item?.effects.some((e) => e.type === 'farmPlot')
              ? 'Ta ferme a toutes ses parcelles'
              : 'Limite atteinte'}
            {status.nextLotsAt &&
              ` — de nouveau dans ${formatWait(Date.parse(status.nextLotsAt) - serverNow)}`}
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {status.maxLotsPerPurchase > 1 && (
              <Stepper value={chosen} max={max} onChange={setLots} unit="lot" />
            )}
            <button
              className="btn-primary flex-1 basis-auto"
              disabled={max === 0 || buying}
              onClick={() => onBuy(chosen)}
            >
              {max === 0
                ? 'Pas assez de ₽'
                : buying
                  ? 'Achat…'
                  : `Acheter · ${formatPrice(entry, price * chosen)}`}
            </button>
          </div>
        )}
        {!locked && status.state !== 'soldOut' && gift && (
          <p className="mt-1 text-center text-xs text-emerald-600 dark:text-emerald-400">
            🎁 + {gift.quantity} {itemName(ctx, gift.itemId)} en cadeau
          </p>
        )}
      </div>
    </li>
  );
}

/** Choix d'une quantité entre 1 et `max`. */
function Stepper({
  value,
  max,
  onChange,
  unit,
}: {
  value: number;
  max: number;
  onChange: (v: number) => void;
  unit: string;
}) {
  return (
    <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700">
      <button
        className="px-2.5 py-1.5 text-slate-500 disabled:opacity-30"
        disabled={value <= 1}
        onClick={() => onChange(value - 1)}
        aria-label={`Un ${unit} de moins`}
      >
        −
      </button>
      <input
        type="number"
        className="w-12 bg-transparent text-center text-sm [appearance:textfield]"
        value={value}
        min={1}
        max={Math.max(1, max)}
        aria-label={`Nombre de ${unit}s`}
        onChange={(e) => onChange(e.target.valueAsNumber || 1)}
      />
      <button
        className="px-2.5 py-1.5 text-slate-500 disabled:opacity-30"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`Un ${unit} de plus`}
      >
        +
      </button>
    </div>
  );
}

/** Revente : objets du sac qui ont un prix de revente, avec confirmation. */
function SellPanel({ ctx }: { ctx: GameContext }) {
  const queryClient = useQueryClient();
  const inventory = useInventory();
  const [pending, setPending] = useState<{ itemId: string; quantity: number } | null>(null);
  const [receipt, setReceipt] = useState<SellResponse | null>(null);

  const sell = useMutation({
    mutationFn: (input: { itemId: string; quantity: number }) => sellItem(input),
    onSuccess: (data) => {
      setPending(null);
      setReceipt(data);
      return Promise.all(
        [keys.shop, keys.inventory, keys.me].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      );
    },
  });

  if (inventory.isPending) return <p className="text-sm text-slate-500">Chargement…</p>;
  if (!inventory.data) return <p className="text-sm text-red-600">{errorText(inventory.error)}</p>;

  const sellable = inventory.data
    .flatMap((stack) => {
      const item = ctx.item(stack.itemId);
      return item && item.sellPrice !== null && stack.quantity > 0
        ? [{ item, sellPrice: item.sellPrice, owned: stack.quantity }]
        : [];
    })
    .sort((a, b) => a.item.name.localeCompare(b.item.name, 'fr'));
  const pendingItem = pending && ctx.item(pending.itemId);

  return (
    <>
      <p className="text-sm text-slate-500">
        Revends les objets de ton sac. Certains objets précieux ne se revendent pas.
      </p>
      {sell.error && <p className="text-sm text-red-600">{errorText(sell.error)}</p>}
      {sellable.length === 0 ? (
        <p className="text-sm text-slate-500">Tu n’as aucun objet à revendre.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {sellable.map(({ item, sellPrice, owned }) => (
            <SellCard
              key={item.id}
              ctx={ctx}
              itemId={item.id}
              sellPrice={sellPrice}
              owned={owned}
              onSell={(quantity) => {
                sell.reset();
                setPending({ itemId: item.id, quantity });
              }}
            />
          ))}
        </ul>
      )}

      <Modal open={!!pending} onClose={() => !sell.isPending && setPending(null)}>
        {pending && pendingItem?.sellPrice != null && (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <img
              src={itemIcon(ctx, pending.itemId)}
              alt=""
              className="h-16 w-16 [image-rendering:pixelated]"
            />
            <p className="text-lg font-semibold">
              Vendre {pending.quantity} {pendingItem.name} pour{' '}
              {formatMoney(pendingItem.sellPrice * pending.quantity)} ?
            </p>
            <p className="text-sm text-slate-500">La vente est définitive.</p>
            <div className="mt-2 flex gap-2">
              <button
                className="btn-ghost"
                disabled={sell.isPending}
                onClick={() => setPending(null)}
              >
                Annuler
              </button>
              <button
                className="btn-primary"
                disabled={sell.isPending}
                onClick={() => sell.mutate(pending)}
              >
                {sell.isPending ? 'Vente…' : 'Vendre'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!receipt} onClose={() => setReceipt(null)}>
        {receipt && (
          <div className="flex flex-col items-center gap-3 py-2 text-center">
            <motion.p
              className="text-3xl font-bold text-amber-600 dark:text-amber-400"
              initial={{ y: 20, scale: 0.5, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 14 }}
            >
              + {formatMoney(receipt.totalPrice)}
            </motion.p>
            <motion.p
              className="text-sm text-slate-500"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              − {receipt.quantity} {itemName(ctx, receipt.itemId)} · solde{' '}
              {formatMoney(receipt.currency)} · il t’en reste {receipt.inventoryQuantity}
            </motion.p>
            <button className="btn-primary mt-2" onClick={() => setReceipt(null)}>
              Merci !
            </button>
          </div>
        )}
      </Modal>
    </>
  );
}

function SellCard({
  ctx,
  itemId,
  sellPrice,
  owned,
  onSell,
}: {
  ctx: GameContext;
  itemId: string;
  sellPrice: number;
  owned: number;
  onSell: (quantity: number) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const item = ctx.item(itemId);
  const chosen = Math.min(Math.max(1, quantity), owned);

  return (
    <li className="card flex flex-col gap-3 p-4">
      <div className="flex items-start gap-3">
        <img
          src={itemIcon(ctx, itemId)}
          alt=""
          className="h-12 w-12 shrink-0 [image-rendering:pixelated]"
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="font-semibold">{item?.name ?? itemId}</span>
            <span className="shrink-0 font-semibold">{formatMoney(sellPrice)}</span>
          </p>
          {item && (
            <p className={`text-xs ${RARITY_STYLES[item.rarity]}`}>{RARITY_LABELS[item.rarity]}</p>
          )}
          <p className="text-xs text-slate-500">Dans ton sac : {owned}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap items-center gap-2">
        <Stepper value={chosen} max={owned} onChange={setQuantity} unit="objet" />
        <button
          className="btn-ghost px-2.5"
          disabled={chosen === owned}
          onClick={() => setQuantity(owned)}
        >
          Tout
        </button>
        <button className="btn-primary flex-1 basis-auto" onClick={() => onSell(chosen)}>
          Vendre · {formatMoney(sellPrice * chosen)}
        </button>
      </div>
    </li>
  );
}

/** Bouton « Vendre », à part des catégories, puis le solde affiché. */
function SideTabs({
  selling,
  onSelect,
  balance,
}: {
  selling: boolean;
  onSelect: (tab: string) => void;
  balance: string;
}) {
  return (
    <>
      {/* Vendre : à part des catégories d'achat, pour bien le distinguer. */}
      <button
        type="button"
        aria-pressed={selling}
        onClick={() => onSelect(SELL_TAB)}
        className={`pixel-label flex items-center gap-1.5 rounded-lg border-2 border-ink px-4 py-3.5 shadow-[3px_3px_0_rgb(40_48_72/0.3)] transition ${
          selling
            ? 'bg-[#f8d030] text-ink shadow-[inset_0_-3px_0_rgb(0_0_0/0.2)]'
            : 'bg-[#48a858] text-white hover:bg-[#3c9048]'
        }`}
      >
        <span aria-hidden>💰</span>
        Vendre
      </button>
      <p className="rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
        {balance}
      </p>
    </>
  );
}

/** Animation d'achat : l'objet tombe dans le sac (ou la parcelle rejoint la ferme). */
function PurchaseReceipt({
  ctx,
  receipt,
  onClose,
}: {
  ctx: GameContext;
  receipt: PurchaseResponse | null;
  onClose: () => void;
}) {
  return (
    <Modal open={!!receipt} onClose={onClose}>
      {receipt && (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <motion.img
            src={itemIcon(ctx, receipt.itemId)}
            alt=""
            className="h-20 w-20 [image-rendering:pixelated]"
            initial={{ y: -60, scale: 0.4, opacity: 0, rotate: -30 }}
            animate={{ y: 0, scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 14 }}
          />
          <motion.p
            className="text-xl font-bold"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            {receipt.farmPlots !== null
              ? `${receipt.quantity > 1 ? `${receipt.quantity} nouvelles parcelles débloquées` : 'Nouvelle parcelle débloquée'} !`
              : `+ ${receipt.quantity} ${itemName(ctx, receipt.itemId)}`}
          </motion.p>
          <motion.p
            className="text-sm text-slate-500"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
          >
            {receipt.gift && (
              <span className="block font-semibold text-emerald-600 dark:text-emerald-400">
                🎁 + {receipt.gift.quantity} {itemName(ctx, receipt.gift.itemId)} en cadeau !
              </span>
            )}
            {ctx.shopEntry(receipt.entryId)?.currency === 'battlePoints'
              ? `− ${receipt.totalPrice.toLocaleString('fr-FR')} PC · il te reste ${receipt.battlePoints.toLocaleString('fr-FR')} PC`
              : `− ${formatMoney(receipt.totalPrice)} · solde ${formatMoney(receipt.currency)}`}{' '}
            ·{' '}
            {receipt.farmPlots !== null
              ? `ta ferme compte ${receipt.farmPlots} parcelle${receipt.farmPlots > 1 ? 's' : ''}`
              : `tu en as ${receipt.inventoryQuantity} dans ton sac`}
          </motion.p>
          <button className="btn-primary mt-2" onClick={onClose}>
            Merci !
          </button>
        </div>
      )}
    </Modal>
  );
}
