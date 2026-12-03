import { and, eq, inArray } from 'drizzle-orm';
import { itemDeposits, rewardClaims } from '@poke/db';
import type { Db } from '@poke/db';
import { museumPageOf, museumPageProgress } from '@poke/game-core';
import type { DepositMuseumItemResponse, MuseumResponse } from '@poke/shared';
import type { ContentCache } from '../content-cache';
import { GameError } from './errors';
import { requireStartedProfile } from './expeditions';
import { takeItems } from './store';
import { playerTransaction } from './tx';

/**
 * Musée : le joueur y expose un exemplaire de chaque objet (il quitte le sac pour toujours). Le
 * dépôt qui remplit une page inscrit la page dans `reward_claims` (`museum`, la catégorie) : son
 * bonus d'argent reste acquis même si de nouveaux objets s'ajoutent ensuite à la page.
 */

/** Objets exposés au Musée par le joueur, restreints à `itemIds` s'il est donné. */
async function depositedItemIds(
  db: Db,
  ownerId: string,
  itemIds?: readonly string[],
): Promise<Set<string>> {
  const rows = await db
    .select({ itemId: itemDeposits.itemId })
    .from(itemDeposits)
    .where(
      and(
        eq(itemDeposits.ownerId, ownerId),
        itemIds ? inArray(itemDeposits.itemId, [...itemIds]) : undefined,
      ),
    );
  return new Set(rows.map((r) => r.itemId));
}

/** Objets exposés, tels que le jeu les affiche (les pages remplies viennent de la progression). */
export async function museumState(db: Db, ownerId: string): Promise<MuseumResponse> {
  return { depositedItemIds: [...(await depositedItemIds(db, ownerId))] };
}

/**
 * Expose un exemplaire d'un objet du sac au Musée. Refusé si aucune page ne le demande, s'il y est
 * déjà, ou si le sac n'en a pas. Renvoie la page que le dépôt vient de remplir, s'il y en a une.
 */
export async function depositMuseumItem(
  db: Db,
  content: ContentCache,
  userId: string,
  itemId: string,
  now: Date,
): Promise<DepositMuseumItemResponse> {
  const ctx = await content.get();
  await requireStartedProfile(db, userId);
  const page = museumPageOf(ctx, itemId);
  if (!page) throw new GameError(404, 'NOT_IN_MUSEUM');

  return playerTransaction(db, userId, async (tx) => {
    const inserted = await tx
      .insert(itemDeposits)
      .values({ ownerId: userId, itemId, depositedAt: now })
      .onConflictDoNothing()
      .returning({ itemId: itemDeposits.itemId });
    if (inserted.length === 0) throw new GameError(409, 'ALREADY_DEPOSITED');
    if (!(await takeItems(tx, userId, itemId, 1))) throw new GameError(409, 'ITEM_MISSING');

    const deposited = await depositedItemIds(tx, userId, page.itemIds);
    if (!museumPageProgress(page, deposited).complete) return { itemId, completedPage: null };
    const claimed = await tx
      .insert(rewardClaims)
      .values({
        ownerId: userId,
        kind: 'museum',
        rewardId: page.category,
        contentVersionId: ctx.content.versionId,
        claimedAt: now,
      })
      .onConflictDoNothing()
      .returning({ rewardId: rewardClaims.rewardId });
    return { itemId, completedPage: claimed.length > 0 ? page.category : null };
  });
}
