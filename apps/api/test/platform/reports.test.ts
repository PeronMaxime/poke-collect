import { beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { adminAuditLog, guildMessages, playerProfiles } from '@poke/db';
import type {
  GuildMessagesResponse,
  GuildStateResponse,
  ModerationReportsResponse,
} from '@poke/shared';
import { testApi } from '../support/api';
import type { Call } from '../support/api';

/**
 * Signalements : un joueur signale un dresseur ou un message de sa guilde, la modération les liste
 * et les traite (journalisé).
 */

const api = testApi({ start: '2026-11-26T10:00:00Z' });
const { handle } = api;

const reportUrl = (name: string) => `/api/trainers/${encodeURIComponent(name)}/report`;

describe('signalements', () => {
  let admin: Call;
  let sacha: { call: Call; userId: string };
  let regis: { call: Call; userId: string };

  beforeAll(async () => {
    const chen = await api.newPlayer('chen@example.com', 'Chen');
    admin = (await api.promoteAdmin(chen.userId, chen.cookie)).call;
    sacha = await api.newPlayer('sacha@example.com', 'Sacha');
    regis = await api.newPlayer('regis@example.com', 'Regis');
  });

  const openReports = async () =>
    (await admin<ModerationReportsResponse>('GET', '/api/admin/moderation/reports')).body;

  it('signale un dresseur depuis sa fiche, une fois tant que c’est ouvert', async () => {
    const sent = await sacha.call('POST', reportUrl('regis'), {
      reason: 'offensive_name',
      details: '  Nom injurieux  ',
    });
    expect(sent.status).toBe(204);
    expect(await sacha.call('POST', reportUrl('Regis'), { reason: 'cheating' })).toMatchObject({
      status: 409,
      body: { error: 'ALREADY_REPORTED' },
    });

    const list = await openReports();
    expect(list.openCount).toBe(1);
    expect(list.reports[0]).toMatchObject({
      kind: 'player',
      reason: 'offensive_name',
      details: 'Nom injurieux',
      status: 'open',
      targetUserId: regis.userId,
      targetName: 'Regis',
      targetCurrentName: null,
      reporterName: 'Sacha',
      message: null,
      openOnTarget: 1,
      handled: null,
    });
  });

  it('refuse soi-même, un inconnu et un motif hors liste', async () => {
    expect((await sacha.call('POST', reportUrl('Sacha'), { reason: 'spam' })).body).toEqual({
      error: 'CANNOT_TARGET_SELF',
    });
    expect((await sacha.call('POST', reportUrl('Personne'), { reason: 'spam' })).status).toBe(404);
    expect((await sacha.call('POST', reportUrl('Regis'), { reason: 'autre' })).status).toBe(400);
  });

  it('signale un message de sa guilde : texte gardé même supprimé', async () => {
    await handle.db
      .update(playerProfiles)
      .set({ currency: 500_000 })
      .where(eq(playerProfiles.userId, regis.userId));
    const created = await regis.call<GuildStateResponse>('POST', '/api/guilds', {
      name: 'Bourg Palette',
      description: '',
      joinMode: 'open',
    });
    const guildId = created.body.guild!.id;
    expect((await sacha.call('POST', `/api/guilds/${guildId}/join`)).status).toBe(200);
    expect(
      (await regis.call('POST', '/api/guild/messages', { body: 'Message blessant' })).status,
    ).toBe(204);
    const messages = await sacha.call<GuildMessagesResponse>('GET', '/api/guild/messages');
    const target = messages.body.messages.find((m) => m.body === 'Message blessant')!;
    const system = messages.body.messages.find((m) => m.trainerName === null)!;
    const reportMessage = (id: string, who = sacha, reason = 'harassment') =>
      who.call('POST', `/api/guild/messages/${id}/report`, { reason });

    // Le nom ne se signale pas sur un message ; ni son propre message, ni un message du jeu.
    expect((await reportMessage(target.id, sacha, 'offensive_name')).status).toBe(400);
    expect((await reportMessage(target.id, regis)).body).toEqual({ error: 'CANNOT_TARGET_SELF' });
    expect((await reportMessage(system.id)).body).toEqual({ error: 'MESSAGE_NOT_FOUND' });

    expect((await reportMessage(target.id)).status).toBe(204);
    expect((await reportMessage(target.id)).body).toEqual({ error: 'ALREADY_REPORTED' });

    // Un joueur d'une autre guilde (ou sans guilde) ne le voit pas.
    const ondine = await api.newPlayer('ondine@example.com', 'Ondine');
    expect((await reportMessage(target.id, ondine)).status).toBe(404);

    await handle.db.delete(guildMessages).where(eq(guildMessages.id, target.id));
    const reported = (await openReports()).reports.find((r) => r.kind === 'message');
    expect(reported).toMatchObject({
      kind: 'message',
      reason: 'harassment',
      targetName: 'Regis',
      openOnTarget: 2,
      message: { id: target.id, body: 'Message blessant', guildId, guildName: 'Bourg Palette' },
    });
    expect(reported!.message!.present).toBe(false);
  });

  it('traiter, classer, rouvrir : journalisé, et on peut signaler à nouveau', async () => {
    const [report] = (await openReports()).reports.filter((r) => r.kind === 'player');
    const url = `/api/admin/moderation/reports/${report!.id}`;
    expect((await admin('PATCH', url, { status: 'resolved', note: 'Renommé' })).status).toBe(204);

    const closed = await admin<ModerationReportsResponse>(
      'GET',
      '/api/admin/moderation/reports?status=closed',
    );
    expect(closed.body.reports[0]).toMatchObject({
      id: report!.id,
      status: 'resolved',
      handled: { by: 'Chen', note: 'Renommé', at: '2026-11-26T10:00:00.000Z' },
    });
    expect((await openReports()).openCount).toBe(1);
    const [logged] = await handle.db
      .select()
      .from(adminAuditLog)
      .where(
        and(
          eq(adminAuditLog.action, 'moderation.report_update'),
          eq(adminAuditLog.entityId, report!.id),
        ),
      );
    expect(logged).toMatchObject({
      before: { status: 'open', note: '' },
      after: { status: 'resolved', note: 'Renommé' },
    });

    // Une fois traité, le même dresseur peut être signalé à nouveau.
    expect((await sacha.call('POST', reportUrl('Regis'), { reason: 'cheating' })).status).toBe(204);

    expect((await admin('PATCH', url, { status: 'open' })).status).toBe(204);
    const reopened = (await openReports()).reports.find((r) => r.id === report!.id);
    expect(reopened).toMatchObject({ status: 'open', handled: null });
    expect(
      (
        await admin('PATCH', '/api/admin/moderation/reports/00000000-0000-4000-8000-000000000000', {
          status: 'dismissed',
        })
      ).status,
    ).toBe(404);
  });

  it('au plus 10 signalements par 24 h', async () => {
    const pierre = await api.newPlayer('pierre@example.com', 'Pierre');
    const names = Array.from({ length: 11 }, (_, i) => `Cible${String.fromCharCode(65 + i)}`);
    for (const [i, name] of names.entries()) {
      await api.newPlayer(`cible${i}@example.com`, name);
    }
    for (const name of names.slice(0, 10)) {
      expect((await pierre.call('POST', reportUrl(name), { reason: 'spam' })).status).toBe(204);
      api.advance(60);
    }
    // Le premier date de 10 h : une place se libère dans 14 h.
    expect(await pierre.call('POST', reportUrl(names[10]!), { reason: 'spam' })).toMatchObject({
      status: 429,
      body: { error: 'REPORT_LIMIT_REACHED', retryAfter: 14 * 3600 },
    });
    api.advance(14 * 60);
    expect((await pierre.call('POST', reportUrl(names[10]!), { reason: 'spam' })).status).toBe(204);
  });

  it('la liste est réservée à l’admin', async () => {
    expect((await sacha.call('GET', '/api/admin/moderation/reports')).status).toBe(403);
  });
});
