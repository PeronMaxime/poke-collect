import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { playerProfiles, trainerProgress } from '@poke/db';
import type {
  BuyCoinsResponse,
  CasinoResponse,
  ClaimPrizeResponse,
  InventoryEntryDto,
  PokemonDto,
  SpinResponse,
} from '@poke/shared';
import { testApi } from '../support/api';

const api = testApi({ start: '2026-12-08T10:00:00Z' });
const { handle, newPlayer } = api;

describe('Casino', () => {
  let call: Awaited<ReturnType<typeof newPlayer>>['call'];
  let userId: string;
  const state = () => call<CasinoResponse & { error?: string }>('GET', '/api/casino');
  const setProfile = (values: { currency?: number; casinoCoins?: number }) =>
    handle.db.update(playerProfiles).set(values).where(eq(playerProfiles.userId, userId));
  const spin = (bet: number) =>
    call<SpinResponse & { error?: string }>('POST', '/api/casino/spin', { bet });
  const claim = (prizeId: string) =>
    call<ClaimPrizeResponse & { error?: string }>('POST', '/api/casino/prizes', { prizeId });

  beforeAll(async () => {
    ({ call, userId } = await newPlayer('casino@test.fr', 'Flambeuse'));
  });

  it('reste fermé avant la victoire contre Blanche', async () => {
    expect((await state()).body).toMatchObject({ error: 'TAB_LOCKED', tab: 'casino' });
    expect((await spin(1)).body).toMatchObject({ error: 'TAB_LOCKED' });
    await handle.db
      .insert(trainerProgress)
      .values({ ownerId: userId, trainerId: 'blanche', wins: 1 });
  });

  it('offre les jetons de bienvenue une seule fois', async () => {
    await setProfile({ currency: 5_000 });
    const first = await state();
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    // Une lecture ne donne rien : les jetons attendent d'être récupérés.
    expect(first.body).toMatchObject({ coins: 0, currency: 5_000, welcomeCoins: 20 });
    expect((await state()).body.welcomeCoins).toBe(20);
    const welcome = () => call<CasinoResponse & { error?: string }>('POST', '/api/casino/welcome');
    expect((await welcome()).body).toMatchObject({ coins: 20, currency: 5_000, welcomeCoins: 0 });
    const again = await welcome();
    expect(again.status).toBe(409);
    expect(again.body.error).toBe('ALREADY_CLAIMED');
    expect((await state()).body).toMatchObject({ coins: 20, currency: 5_000, welcomeCoins: 0 });
  });

  it('vend les jetons au prix du contenu, dans la limite de l’argent', async () => {
    const bought = await call<BuyCoinsResponse>('POST', '/api/casino/coins', { quantity: 3 });
    expect(bought.body).toEqual({ quantity: 3, totalPrice: 3_000, coins: 23, currency: 2_000 });
    const tooMany = await call<{ error: string }>('POST', '/api/casino/coins', { quantity: 3 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error).toBe('NOT_ENOUGH_MONEY');
    expect((await state()).body.coins).toBe(23);
  });

  it('joue une partie : mise débitée, gain crédité selon les lignes', async () => {
    expect((await spin(2)).body.error).toBe('INVALID_BET');
    let coins = 23;
    for (let i = 0; i < 10; i++) {
      const res = await spin(1);
      expect(res.status, JSON.stringify(res.body)).toBe(200);
      expect(res.body.grid).toHaveLength(3);
      expect(res.body.won).toBe(res.body.wins.reduce((s, w) => s + w.coins, 0));
      coins = coins - 1 + res.body.won;
      expect(res.body.coins).toBe(coins);
    }
    await setProfile({ casinoCoins: 4 });
    const broke = await spin(5);
    expect(broke.status).toBe(409);
    expect(broke.body.error).toBe('NOT_ENOUGH_COINS');
    expect((await state()).body.coins).toBe(4);
  });

  it('échange les lots contre des jetons : objets au sac, Pokémon au PC', async () => {
    expect((await claim('inconnu')).body.error).toBe('PRIZE_NOT_FOUND');
    expect((await claim('porygon')).body.error).toBe('NOT_ENOUGH_COINS');
    await setProfile({ casinoCoins: 1_010 });

    const candy = await claim('rare-candy');
    expect(candy.body).toMatchObject({
      coins: 1_000,
      item: { itemId: 'rare-candy', quantity: 1 },
      pokemon: null,
    });
    const inventory = await call<InventoryEntryDto[]>('GET', '/api/inventory');
    expect(inventory.body.find((i) => i.itemId === 'rare-candy')?.quantity).toBeGreaterThan(0);

    const porygon = await claim('porygon');
    expect(porygon.status, JSON.stringify(porygon.body)).toBe(200);
    expect(porygon.body).toMatchObject({
      coins: 0,
      item: null,
      pokemon: { speciesId: 137, level: 5, origin: 'casino' },
      newSpeciesIds: [137],
    });
    const pc = await call<PokemonDto[]>('GET', '/api/pokemon');
    expect(pc.body.some((p) => p.id === porygon.body.pokemon!.id)).toBe(true);
  });

  it('ne propose un lot à condition qu’une fois sa région débloquée', async () => {
    await setProfile({ casinoCoins: 2_000 });
    const before = (await state()).body.prizeIds;
    expect(before).toContain('porygon');
    expect(before).not.toContain('rotom');
    const locked = await claim('rotom');
    expect(locked.status).toBe(403);
    expect(locked.body.error).toBe('PRIZE_LOCKED');
    expect((await state()).body.coins).toBe(2_000);

    // Région ouverte (accès acquis gardé) : le lot apparaît et s'échange.
    await handle.db
      .update(playerProfiles)
      .set({ openedRegions: ['sinnoh'] })
      .where(eq(playerProfiles.userId, userId));
    expect((await state()).body.prizeIds).toContain('rotom');
    const rotom = await claim('rotom');
    expect(rotom.status, JSON.stringify(rotom.body)).toBe(200);
    expect(rotom.body).toMatchObject({ coins: 1_000, pokemon: { speciesId: 479, level: 5 } });
  });
});
