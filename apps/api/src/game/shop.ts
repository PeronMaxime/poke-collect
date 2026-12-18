import { and, eq, gt, inArray, isNull, or, sql } from 'drizzle-orm';
import { playerProfiles, shopPurchases, shopSales, shopSeen } from '@poke/db';
import type { Db } from '@poke/db';
import type { ShopEntry } from '@poke/content';
import { checkPurchase, farmPlotEffect, shopEntryStatus } from '@poke/game-core';
import type { GameContext, ShopPurchaseRecord } from '@poke/game-core';
import type {
  PurchaseInput,
  PurchaseResponse,
  SellInput,
  SellResponse,
  ShopEntryStatusDto,
  ShopResponse,
} from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { playerTransaction } from './tx';
import { requireStartedProfile } from './expeditions';
import { addItems, itemQuantity, playerFacilityPlaces, playerProgress, takeItems } from './store';

/**
 * Boutique : état des articles pour un joueur (évalué paresseusement à l'ouverture), achats et
 * ventes en une transaction, badge « Nouveau ! ».
 */

const WEEK_MS = 7 * 24 * 3_600_000;

/**
 * Achats comptant pour les limites et les prix : tous pour une limite totale ou un prix croissant
 * (parcelles de ferme), 7 jours sinon.
 */
async function limitedPurchases(
  db: Db,
  ctx: GameContext,
  userId: string,
  now: Date,
): Promise<ShopPurchaseRecord[]> {
  const allTime = (e: ShopEntry) =>
    e.purchaseLimit?.period === 'total' || !!farmPlotEffect(ctx, e.itemId);
  const limited = ctx.shopEntries.filter((e) => e.purchaseLimit || allTime(e));
  const totalIds = limited.filter(allTime).map((e) => e.id);
  const periodIds = limited.filter((e) => !allTime(e)).map((e) => e.id);
  if (limited.length === 0) return [];
  const rows = await db
    .select({
      entryId: shopPurchases.shopEntryId,
      lots: shopPurchases.lots,
      at: shopPurchases.purchasedAt,
    })
    .from(shopPurchases)
    .where(
      and(
        eq(shopPurchases.ownerId, userId),
        or(
          totalIds.length > 0 ? inArray(shopPurchases.shopEntryId, totalIds) : undefined,
          periodIds.length > 0
            ? and(
                inArray(shopPurchases.shopEntryId, periodIds),
                gt(shopPurchases.purchasedAt, new Date(now.getTime() - WEEK_MS)),
              )
            : undefined,
        ),
      ),
    );
  return rows;
}

/**
 * Articles visibles pour le joueur. Les articles débloqués pour la première fois sont
 * enregistrés (date de déblocage) : ils restent « Nouveau ! » jusqu'à ce que le joueur les voie.
 */
export async function shopState(
  db: Db,
  content: ContentCache,
  userId: string,
  now: Date,
): Promise<ShopResponse> {
  const ctx = await content.get();
  const profile = await requireStartedProfile(db, userId);
  const [progress, purchases, seenRows] = await Promise.all([
    playerProgress(db, ctx, userId),
    limitedPurchases(db, ctx, userId, now),
    db.select().from(shopSeen).where(eq(shopSeen.ownerId, userId)),
  ]);
  const seen = new Map(seenRows.map((r) => [r.shopEntryId, r]));

  const entries: ShopEntryStatusDto[] = [];
  const newlyUnlocked: string[] = [];
  for (const entry of ctx.shopEntries) {
    const status = shopEntryStatus(ctx, entry, progress, purchases, now);
    if (status.state === 'hidden') continue;
    const unlocked = status.state !== 'locked';
    const row = seen.get(entry.id);
    if (unlocked && !row) newlyUnlocked.push(entry.id);
    entries.push({
      entryId: entry.id,
      state: status.state,
      price: status.price,
      maxLotsPerPurchase: status.maxLotsPerPurchase,
      remainingLots: status.remainingLots,
      nextLotsAt: status.nextLotsAt?.toISOString() ?? null,
      isNew: unlocked && !row?.seenAt,
    });
  }
  if (newlyUnlocked.length > 0) {
    await db
      .insert(shopSeen)
      .values(
        newlyUnlocked.map((shopEntryId) => ({ ownerId: userId, shopEntryId, unlockedAt: now })),
      )
      .onConflictDoNothing();
  }
  return {
    serverTime: now.toISOString(),
    currency: profile.currency,
    battlePoints: profile.battlePoints,
    entries,
  };
}

/** Le joueur a vu ces articles : fin du badge « Nouveau ! ». */
export async function markShopSeen(db: Db, userId: string, entryIds: string[], now: Date) {
  await db
    .update(shopSeen)
    .set({ seenAt: now })
    .where(
      and(
        eq(shopSeen.ownerId, userId),
        inArray(shopSeen.shopEntryId, entryIds),
        isNull(shopSeen.seenAt),
      ),
    );
}

/**
 * Achat : dans une seule transaction, vérifie la condition d'apparition, la limite d'achat et le
 * solde, débite les Poké Dollars, crédite l'inventaire (ou la ferme d'une parcelle) et enregistre
 * l'achat. Le prix vient toujours du contenu publié.
 */
export async function purchase(
  db: Db,
  content: ContentCache,
  userId: string,
  input: PurchaseInput,
  now: Date,
): Promise<PurchaseResponse> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const entry = ctx.shopEntry(input.entryId);
  if (!entry) throw new GameError(404, 'SHOP_ENTRY_NOT_FOUND');

  return playerTransaction(db, userId, async (tx) => {
    // Verrou sur le profil : deux achats simultanés ne contournent ni le solde ni les limites.
    const [profile] = await tx
      .select({ currency: playerProfiles.currency, battlePoints: playerProfiles.battlePoints })
      .from(playerProfiles)
      .where(eq(playerProfiles.userId, userId))
      .for('update');
    // Monnaie de l'article : Poké Dollars, ou Points Combat (boutique de combat).
    const column =
      entry.currency === 'battlePoints' ? playerProfiles.battlePoints : playerProfiles.currency;
    const balance = entry.currency === 'battlePoints' ? profile!.battlePoints : profile!.currency;
    const shortCode =
      entry.currency === 'battlePoints' ? 'NOT_ENOUGH_BATTLE_POINTS' : 'NOT_ENOUGH_MONEY';
    const [progress, purchases] = await Promise.all([
      playerProgress(tx, ctx, userId),
      limitedPurchases(tx, ctx, userId, now),
    ]);
    const check = checkPurchase(ctx, {
      entry,
      lots: input.lots,
      progress,
      purchases,
      currency: balance,
      now,
    });
    if (!check.ok) {
      switch (check.error) {
        case 'NOT_ON_SALE':
          throw new GameError(409, 'NOT_ON_SALE');
        case 'ENTRY_LOCKED':
          throw new GameError(403, 'ENTRY_LOCKED');
        case 'LIMIT_REACHED':
          throw new GameError(409, 'LIMIT_REACHED', {
            remainingLots: check.remainingLots,
            nextLotsAt: check.nextLotsAt?.toISOString() ?? null,
          });
        case 'NOT_ENOUGH_MONEY':
          throw new GameError(409, shortCode, { totalPrice: check.totalPrice, currency: balance });
      }
    }

    const [debited] = await tx
      .update(playerProfiles)
      .set(
        entry.currency === 'battlePoints'
          ? { battlePoints: sql`${column} - ${check.totalPrice}` }
          : { currency: sql`${column} - ${check.totalPrice}` },
      )
      .where(and(eq(playerProfiles.userId, userId), sql`${column} >= ${check.totalPrice}`))
      .returning({ currency: playerProfiles.currency, battlePoints: playerProfiles.battlePoints });
    if (!debited) throw new GameError(409, shortCode);

    // Parcelle de ferme : débloquée aussitôt, rien n'entre dans le sac (sauf un cadeau).
    const farmPlot = !!farmPlotEffect(ctx, entry.itemId);
    if (farmPlot) {
      await tx
        .update(playerProfiles)
        .set({ farmPlots: sql`${playerProfiles.farmPlots} + ${check.stack.quantity}` })
        .where(eq(playerProfiles.userId, userId));
    }
    await addItems(tx, userId, [
      ...(farmPlot ? [] : [check.stack]),
      ...(check.gift ? [check.gift] : []),
    ]);
    await tx.insert(shopPurchases).values({
      ownerId: userId,
      shopEntryId: entry.id,
      itemId: entry.itemId,
      lots: input.lots,
      quantity: check.stack.quantity,
      totalPrice: check.totalPrice,
      contentVersionId: ctx.content.versionId,
      purchasedAt: now,
    });
    // Acheter un article, c'est l'avoir vu.
    await tx
      .insert(shopSeen)
      .values({ ownerId: userId, shopEntryId: entry.id, unlockedAt: now, seenAt: now })
      .onConflictDoUpdate({
        target: [shopSeen.ownerId, shopSeen.shopEntryId],
        set: { seenAt: sql`coalesce(${shopSeen.seenAt}, excluded.seen_at)` },
      });

    return {
      entryId: entry.id,
      itemId: entry.itemId,
      lots: input.lots,
      quantity: check.stack.quantity,
      totalPrice: check.totalPrice,
      gift: check.gift,
      currency: debited.currency,
      battlePoints: debited.battlePoints,
      inventoryQuantity: await itemQuantity(tx, userId, entry.itemId),
      farmPlots: farmPlot ? await playerFacilityPlaces(tx, ctx, userId, 'farm') : null,
    };
  });
}

/**
 * Vente : dans une seule transaction, retire les objets du sac, crédite les Poké Dollars et
 * enregistre la vente. Le prix vient toujours du contenu publié ; un objet sans prix de revente
 * est invendable.
 */
export async function sell(
  db: Db,
  content: ContentCache,
  userId: string,
  input: SellInput,
  now: Date,
): Promise<SellResponse> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const item = ctx.item(input.itemId);
  if (!item) throw new GameError(404, 'ITEM_NOT_FOUND');
  if (item.sellPrice === null) throw new GameError(409, 'NOT_SELLABLE');
  const totalPrice = item.sellPrice * input.quantity;

  return playerTransaction(db, userId, async (tx) => {
    if (!(await takeItems(tx, userId, item.id, input.quantity))) {
      throw new GameError(409, 'NOT_ENOUGH_ITEMS', {
        inventoryQuantity: await itemQuantity(tx, userId, item.id),
      });
    }
    const [credited] = await tx
      .update(playerProfiles)
      .set({ currency: sql`${playerProfiles.currency} + ${totalPrice}` })
      .where(eq(playerProfiles.userId, userId))
      .returning({ currency: playerProfiles.currency });
    await tx.insert(shopSales).values({
      ownerId: userId,
      itemId: item.id,
      quantity: input.quantity,
      totalPrice,
      contentVersionId: ctx.content.versionId,
      soldAt: now,
    });
    return {
      itemId: item.id,
      quantity: input.quantity,
      totalPrice,
      currency: credited!.currency,
      inventoryQuantity: await itemQuantity(tx, userId, item.id),
    };
  });
}
