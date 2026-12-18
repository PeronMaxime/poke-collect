import { createECDH, randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import { beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { seedContent } from '@poke/content/seed';
import { getSpecies } from '@poke/data';
import {
  arenaBattles,
  arenas,
  dungeonProgress,
  inventory,
  pokemon,
  pushSubscriptions,
  users,
} from '@poke/db';
import type {
  AdminPlayerDetailResponse,
  AdminPlayerDto,
  AdminSpeciesStatsDto,
  AdminTestPokemonDeleteResponse,
  AdminTestItemsResponse,
  AdminTestPokemonResponse,
  AdminTestQuestsResponse,
  AdminTestTrainersResponse,
  QuestsResponse,
  InventoryEntryDto,
  ExpeditionDto,
  PushConfigResponse,
  PushPayload,
  TelemetryResponse,
} from '@poke/shared';
import { MAX_DEVICES, runPushRound, webPushSender } from '../../src/game/push';
import type { PushSender, PushTarget } from '../../src/game/push';
import { testApi } from '../support/api';

/** Faux service push : garde les envois ; les endpoints « gone » sont expirés. */
const sent: { target: PushTarget; payload: PushPayload }[] = [];
const sender: PushSender = async (target, payload) => {
  if (target.endpoint.includes('gone')) return 'gone';
  sent.push({ target, payload });
  return 'ok';
};

const api = testApi({ start: '2026-10-08T10:00:00Z', app: { pushSender: sender } });
const { handle, env, advance, newPlayer, promoteAdmin } = api;
const round = () => runPushRound(handle.db, api.content, sender, api.clock);

/** Clés d'un vrai abonnement (le chiffrement de web-push les vérifie avant d'envoyer). */
const VALID_P256DH = createECDH('prime256v1').generateKeys().toString('base64url');
const VALID_AUTH = randomBytes(16).toString('base64url');

const subscription = (endpoint: string) => ({
  endpoint,
  keys: { p256dh: 'BPubKeyDeTest', auth: 'secretDeTest' },
});

describe('notifications push', () => {
  let player: Awaited<ReturnType<typeof newPlayer>>;

  beforeAll(async () => {
    player = await newPlayer('push@example.com', 'Notifie');
  });

  async function expedition() {
    const started = await player.call<ExpeditionDto>('POST', '/api/expeditions', {
      zoneId: 'route-1',
      team: [player.starter.id],
      balls: { new: null, shiny: null, caught: null },
      berryItemId: null,
    });
    expect(started.status, JSON.stringify(started.body)).toBe(201);
    return started.body;
  }

  it('expose la clé publique et les réglages par défaut', async () => {
    const config = await player.call<PushConfigResponse>('GET', '/api/push');
    expect(config.body).toEqual({
      publicKey: env.vapid!.publicKey,
      settings: { expeditions: true, eggs: true, fossils: true, arenas: true },
      subscriptions: 0,
    });
  });

  it('ne notifie que les joueurs abonnés, une seule fois par expédition', async () => {
    const first = await expedition();
    advance(10);
    expect(await round()).toBe(0); // arrêt possible, mais pas encore de retour de lui-même
    advance(1440);
    expect(await round()).toBe(0); // pas encore abonné : rien n'est marqué

    const sub = await player.call(
      'POST',
      '/api/push/subscriptions',
      subscription('https://fcm.googleapis.com/fcm/send/a'),
    );
    expect(sub.status).toBe(204);
    expect(await round()).toBe(1);
    expect(sent.at(-1)!.payload).toEqual({
      title: 'Expédition terminée : Route 1',
      body: 'Touchez pour récupérer.',
      url: '/#expeditions',
      tag: 'activity',
    });
    expect(await round()).toBe(0);
    expect((await player.call('POST', `/api/expeditions/${first.id}/claim`)).status).toBe(200);
  });

  it('respecte les réglages du joueur', async () => {
    const settings = { expeditions: false, eggs: true, fossils: true, arenas: true };
    expect((await player.call('PUT', '/api/push/settings', settings)).body).toEqual(settings);
    const exp = await expedition();
    advance(1440);
    expect(await round()).toBe(0);
    await player.call('POST', `/api/expeditions/${exp.id}/claim`);
    await player.call('PUT', '/api/push/settings', { ...settings, expeditions: true });
  });

  it('prévient le champion des combats livrés dans son arène', async () => {
    // Combat écrit directement (son challenger importe peu : un nouveau joueur fausserait la
    // télémétrie plus bas).
    const [arena] = await handle.db.insert(arenas).values({ ownerId: player.userId }).returning();
    await handle.db.insert(arenaBattles).values({
      ownerId: player.userId,
      arenaId: arena!.id,
      team: [],
      setup: {} as never,
      contentVersionId: 1,
      endsAt: api.clock,
      claimedAt: api.clock,
      outcome: 'loss',
    });
    expect(await round()).toBe(1);
    expect(sent.at(-1)!.payload).toMatchObject({
      title: 'Ton arène a repoussé un challenger',
      url: '/#arenas',
    });
    expect(await round()).toBe(0);
  });

  it('supprime les abonnements expirés et envoie une notification de test', async () => {
    await player.call(
      'POST',
      '/api/push/subscriptions',
      subscription('https://fcm.googleapis.com/fcm/send/gone'),
    );
    expect((await player.call<PushConfigResponse>('GET', '/api/push')).body.subscriptions).toBe(2);
    const test = await player.call<{ sent: number }>('POST', '/api/push/test');
    expect(test.body.sent).toBe(1);
    const rows = await handle.db
      .select({ endpoint: pushSubscriptions.endpoint })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.ownerId, player.userId));
    expect(rows.map((r) => r.endpoint)).toEqual(['https://fcm.googleapis.com/fcm/send/a']);

    expect(
      (
        await player.call('DELETE', '/api/push/subscriptions', {
          endpoint: 'https://fcm.googleapis.com/fcm/send/a',
        })
      ).status,
    ).toBe(204);
    expect((await player.call<PushConfigResponse>('GET', '/api/push')).body.subscriptions).toBe(0);
  });
});

describe('télémétrie (admin)', () => {
  it('mesure les temps de complétion et les goulets', async () => {
    const admin = await newPlayer('chen-telemetrie@example.com', 'Chen');
    expect((await admin.call('GET', '/api/admin/telemetry')).status).toBe(403);
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    await handle.db
      .insert(inventory)
      .values({ ownerId: admin.userId, itemId: 'charizardite-x', quantity: 2 });

    const res = await admin.call<TelemetryResponse>('GET', '/api/admin/telemetry?days=7');
    expect(res.status).toBe(200);
    const t = res.body;
    expect(t.players).toMatchObject({ total: 2, withStarter: 2, active1d: 1 });
    const first = t.steps.find((s) => s.id === 'first-expedition')!;
    expect(first).toMatchObject({ players: 1, reachedPercent: 50 });
    expect(first.medianHours).toBeGreaterThan(0);
    expect(t.steps.filter((s) => s.kind === 'region').map((s) => s.id)).toEqual(
      seedContent.regions.filter((r) => r.enabled).map((r) => r.id),
    );
    expect(t.zones.find((z) => z.zoneId === 'route-1')).toMatchObject({
      expeditions: 2,
      players: 1,
      avgDurationMinutes: 1440, // plafonnée à la durée maximale,
    });
    expect(t.dexDistribution.reduce((s, b) => s + b.players, 0)).toBe(2);
    expect(t.quests.find((q) => q.questId === 'artikodin')?.steps.length).toBeGreaterThan(0);
    expect(t.dungeons.length).toBeGreaterThan(0);
    expect(t.steps.find((s) => s.id === 'first-dungeon')).toMatchObject({ players: 0 });
    expect(t.megaStones.find((g) => g.itemId === 'charizardite-x')).toMatchObject({
      owners: 1,
      inBags: 2,
      held: 0,
    });
  });
});

describe('joueurs (admin)', () => {
  it('liste les inscrits avec leur présence et ouvre une fiche dresseur', async () => {
    const admin = await newPlayer('chen-joueurs@example.com', 'Orme');
    expect((await admin.call('GET', '/api/admin/players')).status).toBe(403);
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    const player = await newPlayer('sacha-joueurs@example.com', 'Sacha');
    advance(5);
    expect((await admin.call('POST', '/api/presence')).status).toBe(204);
    // Un donjon réussi, une gemme dans le sac (×2) et une autre tenue par un Pokémon.
    await handle.db
      .insert(dungeonProgress)
      .values({ ownerId: player.userId, dungeonId: seedContent.dungeons[0]!.id, wins: 3 });
    await handle.db
      .insert(inventory)
      .values({ ownerId: player.userId, itemId: 'charizardite-x', quantity: 2 });
    await handle.db
      .update(pokemon)
      .set({ megaStone: 'venusaurite' })
      .where(eq(pokemon.ownerId, player.userId));

    const list = await admin.call<AdminPlayerDto[]>('GET', '/api/admin/players');
    expect(list.status).toBe(200);
    const sacha = list.body.find((p) => p.id === player.userId)!;
    expect(sacha).toMatchObject({
      trainerName: 'Sacha',
      email: 'sacha-joueurs@example.com',
      role: 'player',
      starterSpeciesId: 1,
    });
    expect(new Date(sacha.lastSeenAt!).getTime()).toBeGreaterThanOrEqual(api.clock.getTime());
    expect(list.body.find((p) => p.id === admin.userId)?.role).toBe('admin');

    const detail = await admin.call<AdminPlayerDetailResponse>(
      'GET',
      `/api/admin/players/${player.userId}`,
    );
    expect(detail.status).toBe(200);
    expect(detail.body.profile?.trainerName).toBe('Sacha');
    expect(detail.body.speciesCaught).toBe(1);
    expect(detail.body.card).toMatchObject({
      pokemonOwned: 1,
      dungeonsCleared: 3,
      megaStonesOwned: 2,
    });
    expect(detail.body.badges[0]?.regionId).toBe(seedContent.regions[0]!.id);
    expect(detail.body.badges[0]?.badges.every((b) => !b.earned)).toBe(true);

    expect((await admin.call('GET', '/api/admin/players/inconnu')).status).toBe(404);
  });

  it('donne un lot de Pokémon de test aux comptes admin seulement', async () => {
    const admin = await newPlayer('chen-lot@example.com', 'Sorbier');
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    const player = await newPlayer('sacha-lot@example.com', 'Pierre');
    const regionId = seedContent.regions[0]!.id;
    const body = { regionId, level: 60, perfectIvs: true, legendaries: false };

    const refused = await admin.call(
      'POST',
      `/api/admin/players/${player.userId}/test-pokemon`,
      body,
    );
    expect(refused.status).toBe(403);

    const res = await admin.call<AdminTestPokemonResponse>(
      'POST',
      `/api/admin/players/${admin.userId}/test-pokemon`,
      body,
    );
    expect(res.status).toBe(200);
    expect(res.body.added).toBe(res.body.speciesIds.length);
    const families = seedContent.dungeons
      .filter((d) => d.regionId === regionId)
      .flatMap((d) => d.familySpeciesIds);
    expect(families.every((id) => res.body.speciesIds.includes(id))).toBe(true);
    // Tout le Pokédex de la région, sans les légendaires ni les fabuleux.
    const dex = seedContent.regions[0]!.speciesIds.filter(
      (id) => !getSpecies(id)!.isLegendary && !getSpecies(id)!.isMythical,
    );
    expect(dex.every((id) => res.body.speciesIds.includes(id))).toBe(true);
    expect(res.body.speciesIds).not.toContain(144);

    const rows = await handle.db.select().from(pokemon).where(eq(pokemon.ownerId, admin.userId));
    const lot = rows.filter((r) => r.origin === 'admin');
    expect(lot).toHaveLength(res.body.added);
    expect(lot.every((r) => r.level === 60 && r.ivAtk === 31 && r.ivSpe === 31)).toBe(true);

    const detail = await admin.call<AdminPlayerDetailResponse>(
      'GET',
      `/api/admin/players/${admin.userId}`,
    );
    expect(detail.body.speciesCaught).toBe(new Set([1, ...res.body.speciesIds]).size);

    expect(
      (await admin.call('DELETE', `/api/admin/players/${player.userId}/test-pokemon`)).status,
    ).toBe(403);
    const removed = await admin.call<AdminTestPokemonDeleteResponse>(
      'DELETE',
      `/api/admin/players/${admin.userId}/test-pokemon`,
    );
    expect(removed.body).toEqual({ deleted: res.body.added, busy: 0 });
    const left = await handle.db.select().from(pokemon).where(eq(pokemon.ownerId, admin.userId));
    expect(left.map((r) => r.origin)).toEqual(['starter']);
  });

  it('donne un lot de tous les objets à un administrateur et à ses profils seulement', async () => {
    const admin = await newPlayer('chen-objets@example.com', 'Chenobjets');
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    const player = await newPlayer('sacha-objets@example.com', 'Sachaobjets');
    const url = (userId: string) => `/api/admin/players/${userId}/test-items`;

    expect((await admin.call('POST', url(player.userId), { quantity: 5 })).status).toBe(403);
    const res = await admin.call<AdminTestItemsResponse>('POST', url(admin.userId), {
      quantity: 5,
    });
    expect(res.body).toEqual({ items: seedContent.items.length, quantity: 5 });
    const bag = await admin.call<InventoryEntryDto[]>('GET', '/api/inventory');
    const revive = bag.body.find((i) => i.itemId === 'revive');
    expect(revive?.quantity).toBe(5);
    expect(bag.body.filter((i) => i.quantity >= 5)).toHaveLength(seedContent.items.length);

    // Un profil secondaire (bêta) d'un administrateur reçoit aussi les lots de test.
    const profileDetail = async () =>
      (await admin.call<AdminPlayerDetailResponse>('GET', `/api/admin/players/${player.userId}`))
        .body;
    expect((await profileDetail()).testAccount).toBe(false);
    await handle.db
      .update(users)
      .set({ parentUserId: admin.userId })
      .where(eq(users.id, player.userId));
    expect((await profileDetail()).testAccount).toBe(true);
    const secondary = await admin.call<AdminTestItemsResponse>('POST', url(player.userId), {
      quantity: 2,
    });
    expect(secondary.status, JSON.stringify(secondary.body)).toBe(200);
    expect(secondary.body).toEqual({ items: seedContent.items.length, quantity: 2 });
  });

  it('débloque tous les dresseurs et toutes les quêtes d’un administrateur seulement', async () => {
    const admin = await newPlayer('chen-deblocage@example.com', 'Chendeblocage');
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    const player = await newPlayer('sacha-deblocage@example.com', 'Sachadeblocage');
    const url = (userId: string, what: string) => `/api/admin/players/${userId}/test-${what}`;

    expect((await admin.call('POST', url(player.userId, 'trainers'))).status).toBe(403);
    expect((await admin.call('POST', url(player.userId, 'quests'))).status).toBe(403);

    const trainers = await admin.call<AdminTestTrainersResponse>(
      'POST',
      url(admin.userId, 'trainers'),
    );
    expect(trainers.body.total).toBeGreaterThan(0);
    expect(trainers.body.defeated).toBe(trainers.body.total);
    const again = await admin.call<AdminTestTrainersResponse>(
      'POST',
      url(admin.userId, 'trainers'),
    );
    expect(again.body.defeated).toBe(0);

    const quests = await admin.call<AdminTestQuestsResponse>('POST', url(admin.userId, 'quests'));
    expect(quests.body.completed).toBe(quests.body.total);
    const state = await admin.call<QuestsResponse>('GET', '/api/quests');
    expect(state.body.quests).toHaveLength(quests.body.total);
    expect(state.body.quests.every((q) => q.status === 'completed')).toBe(true);
    const claimed = await admin.call('POST', `/api/quests/${state.body.quests[0]!.questId}/claim`);
    expect(claimed.status).toBe(200);
    const twice = await admin.call<AdminTestQuestsResponse>('POST', url(admin.userId, 'quests'));
    expect(twice.body.completed).toBe(0);
  });

  it('compte les captures depuis le début, transférés et évolués compris', async () => {
    const admin = await newPlayer('chen-especes@example.com', 'Platane');
    admin.call = (await promoteAdmin(admin.userId, admin.cookie)).call;
    const stats = async () =>
      new Map(
        (await admin.call<AdminSpeciesStatsDto[]>('GET', '/api/admin/species-stats')).body.map(
          (s) => [s.speciesId, s],
        ),
      );
    const before = await stats();
    const player = await newPlayer('sacha-especes@example.com', 'Regis');
    const counts = async (id: number) => {
      const s = (await stats()).get(id);
      const b = before.get(id);
      return {
        captured: (s?.captured ?? 0) - (b?.captured ?? 0),
        owned: (s?.owned ?? 0) - (b?.owned ?? 0),
        transferred: (s?.transferred ?? 0) - (b?.transferred ?? 0),
      };
    };
    expect(await counts(1)).toEqual({ captured: 1, owned: 1, transferred: 0 });

    // Le starter évolue : toujours capturé en Bulbizarre, possédé en Herbizarre.
    await handle.db.update(pokemon).set({ speciesId: 2 }).where(eq(pokemon.ownerId, player.userId));
    expect(await counts(1)).toEqual({ captured: 1, owned: 0, transferred: 0 });
    expect(await counts(2)).toEqual({ captured: 0, owned: 1, transferred: 0 });

    // Puis il est transféré (un autre Pokémon reste au joueur) : la capture reste comptée, le
    // transfert l'est dans son espèce actuelle.
    const [starterRow] = await handle.db
      .select()
      .from(pokemon)
      .where(eq(pokemon.ownerId, player.userId));
    const { id: _id, ...copy } = starterRow!;
    await handle.db.insert(pokemon).values({ ...copy, speciesId: 4 });
    const transfer = await player.call('POST', '/api/pokemon/transfer', { ids: [starterRow!.id] });
    expect(transfer.status).toBe(200);
    expect(await counts(1)).toEqual({ captured: 1, owned: 0, transferred: 0 });
    expect(await counts(2)).toEqual({ captured: 0, owned: 0, transferred: 1 });
  });
});

describe('notifications push : adresses appelées par le serveur', () => {
  let player: Awaited<ReturnType<typeof newPlayer>>;
  const devices = async () =>
    handle.db
      .select({ endpoint: pushSubscriptions.endpoint })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.ownerId, player.userId))
      .orderBy(pushSubscriptions.id);

  beforeAll(async () => {
    player = await newPlayer('push-ssrf@example.com', 'Pare');
  });

  it('refuse les adresses hors des services push des navigateurs', async () => {
    const subscribe = (endpoint: string) =>
      player.call('POST', '/api/push/subscriptions', subscription(endpoint));
    expect((await subscribe('http://api:3000/api/health')).body).toMatchObject({
      error: 'VALIDATION',
    });
    for (const endpoint of [
      'https://169.254.169.254/latest/meta-data',
      'https://postgres:5432/',
      'https://fcm.googleapis.com:8443/fcm/send/x',
      'https://user:pass@fcm.googleapis.com/fcm/send/x',
      'https://fcm.googleapis.com.example.net/fcm/send/x',
      'https://push.apple.com.example.net/x',
    ]) {
      const res = await subscribe(endpoint);
      expect(res.status, endpoint).toBe(400);
      expect(res.body).toEqual({ error: 'PUSH_ENDPOINT_REFUSED' });
    }
    for (const endpoint of [
      'https://updates.push.services.mozilla.com/wpush/v2/abc',
      'https://web.push.apple.com/QGabc',
      'https://wns2-par02p.notify.windows.com/w/?token=abc',
    ]) {
      expect((await subscribe(endpoint)).status, endpoint).toBe(204);
    }
    expect(await devices()).toHaveLength(3);
  });

  it('n’appelle jamais une adresse enregistrée hors de la liste blanche, et la supprime', async () => {
    await handle.db.insert(pushSubscriptions).values({
      ownerId: player.userId,
      endpoint: 'http://api:3000/api/health',
      p256dh: 'x',
      auth: 'y',
    });
    const before = sent.length;
    const test = await player.call<{ sent: number }>('POST', '/api/push/test');
    expect(test.body.sent).toBe(3);
    expect(sent.slice(before).map((s) => s.target.endpoint)).not.toContain(
      'http://api:3000/api/health',
    );
    expect(await devices()).toHaveLength(3);
  });

  it('limite la notification d’essai à une toutes les 30 secondes', async () => {
    const again = await player.call('POST', '/api/push/test');
    expect(again.status).toBe(429);
    expect(again.body).toMatchObject({ error: 'RATE_LIMITED' });
    advance(1);
    expect((await player.call('POST', '/api/push/test')).status).toBe(200);
  });

  it('garde au plus 10 appareils par joueur, en remplaçant les plus anciens', async () => {
    for (let i = 0; i < MAX_DEVICES + 2; i++) {
      advance(1);
      const endpoint = `https://fcm.googleapis.com/fcm/send/appareil-${i}`;
      await player.call('POST', '/api/push/subscriptions', subscription(endpoint));
    }
    const kept = await devices();
    expect(kept).toHaveLength(MAX_DEVICES);
    expect(kept[0]!.endpoint).toBe('https://fcm.googleapis.com/fcm/send/appareil-2');
    expect((await player.call<PushConfigResponse>('GET', '/api/push')).body.subscriptions).toBe(
      MAX_DEVICES,
    );
  });

  it('abandonne un envoi vers un service qui ne répond pas', async () => {
    // Serveur qui accepte la connexion sans jamais répondre (même pas la poignée de main TLS).
    const silent = createServer(() => {});
    await new Promise<void>((resolve) => silent.listen(0, '127.0.0.1', resolve));
    const { port } = silent.address() as AddressInfo;
    try {
      const send = webPushSender(env.vapid!, 200);
      const started = Date.now();
      await expect(
        send(
          { endpoint: `https://127.0.0.1:${port}/push`, p256dh: VALID_P256DH, auth: VALID_AUTH },
          { title: 't', body: 'b', url: '/', tag: 't' },
        ),
      ).rejects.toThrow();
      expect(Date.now() - started).toBeLessThan(5_000);
    } finally {
      silent.close();
    }
  });
});
