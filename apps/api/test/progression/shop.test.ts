import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import {
  eggs,
  inventory,
  playerProfiles,
  shopPurchases,
  shopSales,
  trainerProgress,
} from '@poke/db';
import type {
  InventoryEntryDto,
  PokemonDto,
  PurchaseResponse,
  SellResponse,
  ShopResponse,
} from '@poke/shared';
import { seedContent } from '@poke/content/seed';
import { testApi } from '../support/api';

// La Poké Ball à l'unité se paie en Points Combat dans une copie du contenu (boutique de combat),
// où les arènes sont ouvertes d'emblée.
const combatContent = {
  ...seedContent,
  balance: {
    ...seedContent.balance,
    tabUnlocks: { ...seedContent.balance.tabUnlocks, arenas: { type: 'always' as const } },
  },
  shopEntries: seedContent.shopEntries.map((e) =>
    e.id === 'poke-ball' ? { ...e, currency: 'battlePoints' as const } : e,
  ),
};

const api = testApi({ start: '2026-10-07T10:00:00Z' });
const { handle, advance, signUp, client } = api;

const setCurrency = (userId: string, currency: number) =>
  handle.db.update(playerProfiles).set({ currency }).where(eq(playerProfiles.userId, userId));

describe('boutique', () => {
  let call: ReturnType<typeof client>;
  let userId: string;

  beforeAll(async () => {
    const signed = await signUp('shop@example.com');
    userId = signed.userId;
    call = client(signed.cookie);
    expect((await call('POST', '/api/profile', { trainerName: 'Acheteur' })).status).toBe(201);
    expect((await call<PokemonDto>('POST', '/api/starter', { speciesId: 4 })).status).toBe(201);
  });

  const shop = async () => (await call<ShopResponse>('GET', '/api/shop')).body;
  const entry = (s: ShopResponse, id: string) => s.entries.find((e) => e.entryId === id);
  const buy = (entryId: string, lots: number) =>
    call<PurchaseResponse>('POST', '/api/shop/purchase', { entryId, lots });

  it('liste les articles visibles : verrouillés affichés, cachés absents, nouveautés', async () => {
    const s = await shop();
    expect(s.currency).toBe(0);
    // Les articles en Points Combat (onglet Combat) restent cachés tant que les arènes sont fermées.
    const [combat, money] = [
      s.entries.filter((e) => e.entryId.startsWith('combat-')),
      s.entries.filter((e) => !e.entryId.startsWith('combat-')),
    ];
    expect(combat).toHaveLength(0);
    expect(money.map((e) => `${e.entryId}:${e.state}${e.isNew ? '*' : ''}`)).toEqual([
      'poke-ball:available*',
      'poke-ball-x10:available*',
      'great-ball:locked',
      'ultra-ball:locked',
      'everstone:locked',
      'moon-stone:locked',
      'water-stone:locked',
      'thunder-stone:locked',
      'fire-stone:locked',
      'leaf-stone:locked',
      'linking-cord:locked',
      'bottle-cap:locked',
      'gold-bottle-cap:locked',
      'adamant-mint:locked',
      'modest-mint:locked',
      'jolly-mint:locked',
      'timid-mint:locked',
      'bold-mint:locked',
      'calm-mint:locked',
      'lonely-mint:locked',
      'naughty-mint:locked',
      'brave-mint:locked',
      'impish-mint:locked',
      'lax-mint:locked',
      'relaxed-mint:locked',
      'mild-mint:locked',
      'rash-mint:locked',
      'quiet-mint:locked',
      'gentle-mint:locked',
      'careful-mint:locked',
      'sassy-mint:locked',
      'hasty-mint:locked',
      'naive-mint:locked',
      'serious-mint:locked',
      'ability-capsule:locked',
      'ability-patch:locked',
      'revive:locked',
    ]);

    const seen = await call('POST', '/api/shop/seen', {
      entryIds: ['poke-ball'],
    });
    expect(seen.status).toBe(204);
    const after = await shop();
    expect(
      after.entries
        .filter((e) => e.isNew && !e.entryId.startsWith('combat-'))
        .map((e) => e.entryId),
    ).toEqual(['poke-ball-x10']);
  });

  it('achète : débit, crédit de l’inventaire, historique', async () => {
    const poor = await buy('poke-ball', 1);
    expect(poor).toMatchObject({
      status: 409,
      body: { error: 'NOT_ENOUGH_MONEY', totalPrice: 200, currency: 0 },
    });

    await setCurrency(userId, 5000);
    const res = await buy('poke-ball-x10', 2);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    // 20 Poké Balls de départ + 2 lots de 10.
    expect(res.body).toEqual({
      entryId: 'poke-ball-x10',
      itemId: 'poke-ball',
      lots: 2,
      quantity: 20,
      totalPrice: 3600,
      // Une Honor Ball offerte par tranche de 10 Poké Balls achetées d'un coup.
      gift: { itemId: 'premier-ball', quantity: 2 },
      currency: 1400,
      inventoryQuantity: 40,
      farmPlots: null,
      battlePoints: 0,
    });
    const inventory = await call<InventoryEntryDto[]>('GET', '/api/inventory');
    expect(inventory.body).toContainEqual({ itemId: 'poke-ball', quantity: 40 });
    expect(inventory.body).toContainEqual({ itemId: 'premier-ball', quantity: 2 });
    const rows = await handle.db
      .select()
      .from(shopPurchases)
      .where(eq(shopPurchases.ownerId, userId));
    expect(rows).toEqual([
      expect.objectContaining({ shopEntryId: 'poke-ball-x10', lots: 2, totalPrice: 3600 }),
    ]);
  });

  it('refuse un article verrouillé, inconnu, ou un nombre de lots invalide', async () => {
    expect(await buy('great-ball', 1)).toMatchObject({
      status: 403,
      body: { error: 'ENTRY_LOCKED' },
    });
    expect(await buy('objet-inconnu', 1)).toMatchObject({
      status: 404,
      body: { error: 'SHOP_ENTRY_NOT_FOUND' },
    });
    expect((await buy('poke-ball', 0)).status).toBe(400);
    expect((await buy('poke-ball', 1000)).status).toBe(400);
  });

  it('débloque les articles avec les badges (badge « Nouveau ! »)', async () => {
    await handle.db.insert(trainerProgress).values({
      ownerId: userId,
      trainerId: 'pierre',
      wins: 1,
      firstWinAt: api.clock,
      lastWinAt: api.clock,
    });
    const s = await shop();
    expect(entry(s, 'great-ball')).toMatchObject({ state: 'available', isNew: true });
    expect(entry(s, 'everstone')).toMatchObject({ state: 'available', isNew: true });
    expect(entry(s, 'ultra-ball')).toMatchObject({ state: 'locked', isNew: false });

    const res = await buy('great-ball', 2);
    expect(res.body).toMatchObject({ currency: 200, inventoryQuantity: 2 });
    // Acheter un article le marque comme vu.
    expect(entry(await shop(), 'great-ball')!.isNew).toBe(false);
  });

  it('article caché et limite d’achat par semaine glissante', async () => {
    expect(entry(await shop(), 'destiny-knot')).toBeUndefined();
    await setCurrency(userId, 30_000);
    expect(await buy('destiny-knot', 1)).toMatchObject({ body: { error: 'ENTRY_LOCKED' } });

    // 10 œufs éclos débloquent le Nœud Destin.
    await handle.db.insert(eggs).values(
      Array.from({ length: 10 }, () => ({
        ownerId: userId,
        speciesId: 4,
        parents: [] as never,
        contentVersionId: 1,
        hatchAt: api.clock,
        seed: 1,
        hatched: true,
      })),
    );
    expect(entry(await shop(), 'destiny-knot')).toMatchObject({
      state: 'available',
      remainingLots: 1,
      isNew: true,
    });
    expect(await buy('destiny-knot', 2)).toMatchObject({
      status: 409,
      body: { error: 'LIMIT_REACHED', remainingLots: 1 },
    });
    expect((await buy('destiny-knot', 1)).status).toBe(200);

    const limited = await buy('destiny-knot', 1);
    expect(limited.body).toMatchObject({
      error: 'LIMIT_REACHED',
      remainingLots: 0,
      nextLotsAt: new Date(api.clock.getTime() + 7 * 24 * 3_600_000).toISOString(),
    });
    expect(entry(await shop(), 'destiny-knot')).toMatchObject({
      state: 'soldOut',
      remainingLots: 0,
    });

    advance(7 * 24 * 60 + 1);
    expect(entry(await shop(), 'destiny-knot')).toMatchObject({
      state: 'available',
      remainingLots: 1,
    });
  });

  it('vend : retrait du sac, crédit au prix de revente, historique', async () => {
    const sell = (itemId: string, quantity: number) =>
      call<SellResponse>('POST', '/api/shop/sell', { itemId, quantity });
    const { currency } = await shop();
    const before = (await call<InventoryEntryDto[]>('GET', '/api/inventory')).body.find(
      (i) => i.itemId === 'poke-ball',
    )!.quantity;

    // Poké Ball : la moitié du prix unitaire le plus bas (lot de 10 à 1 800 ₽).
    const res = await sell('poke-ball', 5);
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toEqual({
      itemId: 'poke-ball',
      quantity: 5,
      totalPrice: 450,
      currency: currency + 450,
      inventoryQuantity: before - 5,
    });
    const rows = await handle.db.select().from(shopSales).where(eq(shopSales.ownerId, userId));
    expect(rows).toEqual([
      expect.objectContaining({ itemId: 'poke-ball', quantity: 5, totalPrice: 450 }),
    ]);

    expect(await sell('poke-ball', before)).toMatchObject({
      status: 409,
      body: { error: 'NOT_ENOUGH_ITEMS', inventoryQuantity: before - 5 },
    });
    await handle.db
      .insert(inventory)
      .values({ ownerId: userId, itemId: 'shiny-charm', quantity: 1 });
    expect(await sell('shiny-charm', 1)).toMatchObject({
      status: 409,
      body: { error: 'NOT_SELLABLE' },
    });
    expect(await sell('objet-inconnu', 1)).toMatchObject({
      status: 404,
      body: { error: 'ITEM_NOT_FOUND' },
    });
    expect((await sell('poke-ball', 0)).status).toBe(400);
    expect((await shop()).currency).toBe(currency + 450);
  });
});

describe('boutique de combat', () => {
  const combat = testApi({ start: '2026-10-07T10:00:00Z', content: combatContent });

  it('se paie en Points Combat, sans toucher aux Poké Dollars', async () => {
    const signed = await combat.signUp('combat-shop@example.com');
    const call = combat.client(signed.cookie);
    expect((await call('POST', '/api/profile', { trainerName: 'Challenger' })).status).toBe(201);
    expect((await call<PokemonDto>('POST', '/api/starter', { speciesId: 4 })).status).toBe(201);
    const profile = eq(playerProfiles.userId, signed.userId);
    await combat.handle.db.update(playerProfiles).set({ currency: 5000 }).where(profile);
    const buy = () =>
      call<PurchaseResponse>('POST', '/api/shop/purchase', { entryId: 'poke-ball', lots: 1 });

    expect(await buy()).toMatchObject({
      status: 409,
      body: { error: 'NOT_ENOUGH_BATTLE_POINTS', totalPrice: 200, currency: 0 },
    });

    await combat.handle.db.update(playerProfiles).set({ battlePoints: 250 }).where(profile);
    const res = await buy();
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toMatchObject({ totalPrice: 200, battlePoints: 50, currency: 5000 });
    expect((await call<ShopResponse>('GET', '/api/shop')).body).toMatchObject({
      currency: 5000,
      battlePoints: 50,
    });
  });
});
