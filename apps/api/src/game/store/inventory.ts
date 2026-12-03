import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm';
import { heldItemStock, inventory } from '@poke/db';
import type { Db } from '@poke/db';
import type { ItemStack } from '@poke/content';
import { charmMultiplier, playerBonuses } from '@poke/game-core';
import type { GameContext, HeldItem } from '@poke/game-core';
import type { HeldItemStockDto, InventoryEntryDto } from '@poke/shared';
import { claimedRewards } from './progress';

/**
 * Le Sac d'un joueur : objets possédés, ajout et retrait, et objets tenus améliorés hors des
 * Pokémon (`held_item_stock`).
 *
 * `takeItems` retire en une requête conditionnelle (`quantity >= n`) : deux retraits simultanés ne
 * peuvent pas faire passer une quantité sous zéro.
 */

/** Ajoute des objets au Sac (les quantités nulles ou négatives sont ignorées). */
export async function addItems(db: Db, ownerId: string, stacks: readonly ItemStack[]) {
  const merged = new Map<string, number>();
  for (const s of stacks) {
    if (s.quantity > 0) merged.set(s.itemId, (merged.get(s.itemId) ?? 0) + s.quantity);
  }
  if (merged.size === 0) return;
  await db
    .insert(inventory)
    .values([...merged].map(([itemId, quantity]) => ({ ownerId, itemId, quantity })))
    .onConflictDoUpdate({
      target: [inventory.ownerId, inventory.itemId],
      set: { quantity: sql`${inventory.quantity} + excluded.quantity` },
    });
}

/** Retire `quantity` objets ; retourne faux (sans rien retirer) si le stock est insuffisant. */
export async function takeItems(db: Db, ownerId: string, itemId: string, quantity: number) {
  if (quantity <= 0) return true;
  const updated = await db
    .update(inventory)
    .set({ quantity: sql`${inventory.quantity} - ${quantity}` })
    .where(
      and(
        eq(inventory.ownerId, ownerId),
        eq(inventory.itemId, itemId),
        sql`${inventory.quantity} >= ${quantity}`,
      ),
    )
    .returning({ itemId: inventory.itemId });
  return updated.length > 0;
}

/** Multiplicateur du Charme Chroma : meilleur objet `shinyCharm` présent dans le sac. */
export async function shinyCharm(db: Db, ctx: GameContext, ownerId: string): Promise<number> {
  const rows = await db
    .select({ itemId: inventory.itemId })
    .from(inventory)
    .where(and(eq(inventory.ownerId, ownerId), gt(inventory.quantity, 0)));
  return charmMultiplier(
    ctx,
    rows.map((r) => r.itemId),
  );
}

/**
 * Multiplicateur shiny des œufs et des fossiles : Charme Chroma possédé × bonus permanent de
 * chance shiny (récompenses réclamées).
 */
export async function shinyBoost(db: Db, ctx: GameContext, ownerId: string): Promise<number> {
  const [charm, claimed] = await Promise.all([
    shinyCharm(db, ctx, ownerId),
    claimedRewards(db, ownerId),
  ]);
  return charm * playerBonuses(ctx, claimed).shiny;
}

/** Quantité d'un objet dans le Sac du joueur (0 s'il n'en a pas). */
export async function itemQuantity(db: Db, ownerId: string, itemId: string): Promise<number> {
  const [row] = await db
    .select({ quantity: inventory.quantity })
    .from(inventory)
    .where(and(eq(inventory.ownerId, ownerId), eq(inventory.itemId, itemId)));
  return row?.quantity ?? 0;
}

/** Quantités possédées de plusieurs objets en une requête (0 pour ceux qu'on n'a pas). */
export async function itemQuantities(
  db: Db,
  ownerId: string,
  itemIds: readonly string[],
): Promise<Map<string, number>> {
  const quantities = new Map(itemIds.map((id) => [id, 0]));
  if (itemIds.length === 0) return quantities;
  const rows = await db
    .select({ itemId: inventory.itemId, quantity: inventory.quantity })
    .from(inventory)
    .where(and(eq(inventory.ownerId, ownerId), inArray(inventory.itemId, [...itemIds])));
  for (const row of rows) quantities.set(row.itemId, row.quantity);
  return quantities;
}

/** Objets que le joueur possède (quantité non nulle), par identifiant. */
export function listInventory(db: Db, ownerId: string): Promise<InventoryEntryDto[]> {
  return db
    .select({ itemId: inventory.itemId, quantity: inventory.quantity })
    .from(inventory)
    .where(and(eq(inventory.ownerId, ownerId), gt(inventory.quantity, 0)))
    .orderBy(asc(inventory.itemId));
}

/**
 * Rend des objets tenus à bonus au joueur : au niveau 1 dans le Sac, aux niveaux suivants dans
 * `held_item_stock`.
 */
export async function addHeldItems(db: Db, ownerId: string, list: readonly HeldItem[]) {
  await addItems(
    db,
    ownerId,
    list.filter((h) => h.level <= 1).map((h) => ({ itemId: h.itemId, quantity: 1 })),
  );
  const merged = new Map<string, HeldItem & { quantity: number }>();
  for (const h of list.filter((h) => h.level > 1)) {
    const key = `${h.itemId}:${h.level}`;
    const entry = merged.get(key) ?? { ...h, quantity: 0 };
    entry.quantity++;
    merged.set(key, entry);
  }
  if (merged.size === 0) return;
  await db
    .insert(heldItemStock)
    .values([...merged.values()].map((e) => ({ ownerId, ...e })))
    .onConflictDoUpdate({
      target: [heldItemStock.ownerId, heldItemStock.itemId, heldItemStock.level],
      set: { quantity: sql`${heldItemStock.quantity} + excluded.quantity` },
    });
}

/**
 * Retire un exemplaire d'un objet tenu à ce niveau (Sac au niveau 1) ; faux, sans rien retirer,
 * si le joueur n'en a pas.
 */
export async function takeHeldItem(db: Db, ownerId: string, itemId: string, level: number) {
  if (level <= 1) return takeItems(db, ownerId, itemId, 1);
  const updated = await db
    .update(heldItemStock)
    .set({ quantity: sql`${heldItemStock.quantity} - 1` })
    .where(
      and(
        eq(heldItemStock.ownerId, ownerId),
        eq(heldItemStock.itemId, itemId),
        eq(heldItemStock.level, level),
        gt(heldItemStock.quantity, 0),
      ),
    )
    .returning({ itemId: heldItemStock.itemId });
  return updated.length > 0;
}

/** Objets tenus améliorés que le joueur possède sans qu'un Pokémon les tienne. */
export function listHeldItemStock(db: Db, ownerId: string): Promise<HeldItemStockDto[]> {
  return db
    .select({
      itemId: heldItemStock.itemId,
      level: heldItemStock.level,
      quantity: heldItemStock.quantity,
    })
    .from(heldItemStock)
    .where(and(eq(heldItemStock.ownerId, ownerId), gt(heldItemStock.quantity, 0)))
    .orderBy(asc(heldItemStock.itemId), asc(heldItemStock.level));
}
