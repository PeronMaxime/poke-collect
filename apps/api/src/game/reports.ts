import { and, count, desc, eq, gt, inArray, isNull, ne } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { guildMessages, guilds, playerProfiles, playerReports, users } from '@poke/db';
import type { Db } from '@poke/db';
import type {
  ModerationReportDto,
  ModerationReportsResponse,
  ReportReason,
  ReportStatus,
  UpdateReportInput,
} from '@poke/shared';
import { GameError } from './errors';
import { requireMembership } from './guilds/common';
import { findTrainer } from './trainers';
import { playerTransaction } from './tx';

/**
 * Signalements : un joueur signale un dresseur ou un message de la discussion de sa guilde
 * (routes `/api/trainers/:name/report` et `/api/guild/messages/:id/report`), la modération les
 * liste et les traite (`routes/admin/moderation.ts`, journalisé).
 */

/**
 * Signalements qu'un joueur peut envoyer sur 24 h glissantes. Garde-fou contre les abus (pas un
 * réglage de jeu) : assez pour signaler toute une discussion, trop peu pour noyer la modération.
 */
const REPORTS_PER_DAY = 10;

const DAY_MS = 24 * 3_600_000;

/** Signalements renvoyés par la liste de l'admin (les plus récents). */
const LIST_LIMIT = 200;

/** Champs communs d'un signalement à enregistrer. */
interface NewReport {
  targetUserId: string;
  targetName: string;
  reason: ReportReason;
  details: string;
  message?: { id: string; body: string; createdAt: Date; guildId: string; guildName: string };
}

/**
 * Vérifie puis enregistre un signalement de `reporterId`, dans sa transaction. Refus
 * `CANNOT_TARGET_SELF`, 409 `ALREADY_REPORTED` (le même dresseur, ou le même message, a déjà un
 * signalement ouvert de ce joueur), 429 `REPORT_LIMIT_REACHED` (avec `retryAfter`, en secondes)
 * au-delà de `REPORTS_PER_DAY`.
 */
async function insertReport(tx: Db, reporterId: string, report: NewReport, now: Date) {
  if (report.targetUserId === reporterId) throw new GameError(409, 'CANNOT_TARGET_SELF');
  const [duplicate] = await tx
    .select({ id: playerReports.id })
    .from(playerReports)
    .where(
      and(
        eq(playerReports.reporterId, reporterId),
        eq(playerReports.status, 'open'),
        report.message
          ? eq(playerReports.messageId, report.message.id)
          : and(
              eq(playerReports.targetUserId, report.targetUserId),
              isNull(playerReports.messageId),
            ),
      ),
    )
    .limit(1);
  if (duplicate) throw new GameError(409, 'ALREADY_REPORTED');

  const recent = await tx
    .select({ createdAt: playerReports.createdAt })
    .from(playerReports)
    .where(
      and(
        eq(playerReports.reporterId, reporterId),
        gt(playerReports.createdAt, new Date(now.getTime() - DAY_MS)),
      ),
    )
    .orderBy(playerReports.createdAt);
  if (recent.length >= REPORTS_PER_DAY) {
    // Une place se libère quand le plus ancien des `REPORTS_PER_DAY` derniers sort des 24 h.
    const freedAt = recent[recent.length - REPORTS_PER_DAY]!.createdAt.getTime() + DAY_MS;
    const retryAfter = Math.max(1, Math.ceil((freedAt - now.getTime()) / 1000));
    throw new GameError(429, 'REPORT_LIMIT_REACHED', { retryAfter });
  }

  const { message } = report;
  await tx.insert(playerReports).values({
    reporterId,
    targetUserId: report.targetUserId,
    targetName: report.targetName,
    reason: report.reason,
    details: report.details,
    messageId: message?.id,
    messageBody: message?.body,
    messageCreatedAt: message?.createdAt,
    guildId: message?.guildId,
    guildName: message?.guildName,
    createdAt: now,
  });
}

/**
 * Signale le dresseur `trainerName` (sans tenir compte de la casse ; seuls ceux qui ont commencé
 * l'aventure sont visibles). Refus `TRAINER_NOT_FOUND`, et ceux de `insertReport`.
 */
export async function reportPlayer(
  db: Db,
  reporterId: string,
  trainerName: string,
  input: { reason: ReportReason; details: string },
  now: Date,
): Promise<void> {
  await playerTransaction(db, reporterId, async (tx) => {
    const target = await findTrainer(tx, trainerName);
    await insertReport(
      tx,
      reporterId,
      { targetUserId: target.userId, targetName: target.trainerName, ...input },
      now,
    );
  });
}

/**
 * Signale un message de la discussion de sa guilde, dont le texte est copié. Refus `NOT_IN_GUILD`,
 * `MESSAGE_NOT_FOUND` (absent, d'une autre guilde, ou message du jeu), et ceux de `insertReport`
 * (`CANNOT_TARGET_SELF` pour son propre message).
 */
export async function reportGuildMessage(
  db: Db,
  reporterId: string,
  messageId: string,
  input: { reason: ReportReason; details: string },
  now: Date,
): Promise<void> {
  await playerTransaction(db, reporterId, async (tx) => {
    const member = await requireMembership(tx, reporterId);
    const [message] = await tx
      .select({
        id: guildMessages.id,
        userId: guildMessages.userId,
        body: guildMessages.body,
        createdAt: guildMessages.createdAt,
        guildId: guildMessages.guildId,
        guildName: guilds.name,
        trainerName: playerProfiles.trainerName,
      })
      .from(guildMessages)
      .innerJoin(guilds, eq(guilds.id, guildMessages.guildId))
      .leftJoin(playerProfiles, eq(playerProfiles.userId, guildMessages.userId))
      .where(and(eq(guildMessages.id, messageId), eq(guildMessages.guildId, member.guildId)));
    if (!message?.userId) throw new GameError(404, 'MESSAGE_NOT_FOUND');
    await insertReport(
      tx,
      reporterId,
      {
        targetUserId: message.userId,
        targetName: message.trainerName ?? '?',
        ...input,
        message,
      },
      now,
    );
  });
}

const reporter = alias(playerProfiles, 'reporter');
const target = alias(playerProfiles, 'target');
const handler = alias(users, 'handler');

/**
 * Signalements à traiter (`open`), ou déjà traités ou classés (`closed`), les plus récents
 * d'abord (au plus `LIST_LIMIT`), avec le nombre de signalements encore ouverts.
 */
export async function listReports(
  db: Db,
  status: 'open' | 'closed',
): Promise<ModerationReportsResponse> {
  const rows = await db
    .select({
      report: playerReports,
      reporterName: reporter.trainerName,
      targetCurrentName: target.trainerName,
      handlerName: handler.name,
      messagePresent: guildMessages.id,
    })
    .from(playerReports)
    .leftJoin(reporter, eq(reporter.userId, playerReports.reporterId))
    .leftJoin(target, eq(target.userId, playerReports.targetUserId))
    .leftJoin(handler, eq(handler.id, playerReports.handledBy))
    .leftJoin(guildMessages, eq(guildMessages.id, playerReports.messageId))
    .where(status === 'open' ? eq(playerReports.status, 'open') : ne(playerReports.status, 'open'))
    .orderBy(desc(playerReports.createdAt), desc(playerReports.id))
    .limit(LIST_LIMIT);

  const targetIds = [
    ...new Set(rows.flatMap((r) => (r.report.targetUserId ? [r.report.targetUserId] : []))),
  ];
  const [openCounts, [total]] = await Promise.all([
    targetIds.length === 0
      ? []
      : db
          .select({ userId: playerReports.targetUserId, n: count() })
          .from(playerReports)
          .where(
            and(eq(playerReports.status, 'open'), inArray(playerReports.targetUserId, targetIds)),
          )
          .groupBy(playerReports.targetUserId),
    db.select({ n: count() }).from(playerReports).where(eq(playerReports.status, 'open')),
  ]);
  const openOn = new Map(openCounts.map((c) => [c.userId, c.n]));

  return {
    openCount: total?.n ?? 0,
    reports: rows.map(({ report: r, ...joined }): ModerationReportDto => ({
      id: r.id,
      kind: r.messageId ? 'message' : 'player',
      reason: r.reason as ReportReason,
      details: r.details,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      targetUserId: r.targetUserId,
      targetName: r.targetName,
      targetCurrentName:
        joined.targetCurrentName && joined.targetCurrentName !== r.targetName
          ? joined.targetCurrentName
          : null,
      reporterName: joined.reporterName,
      message: r.messageId
        ? {
            id: r.messageId,
            body: r.messageBody ?? '',
            createdAt: (r.messageCreatedAt ?? r.createdAt).toISOString(),
            guildId: r.guildId,
            guildName: r.guildName ?? '?',
            present: joined.messagePresent !== null,
          }
        : null,
      openOnTarget: r.targetUserId ? (openOn.get(r.targetUserId) ?? 0) : 0,
      handled: r.handledAt
        ? { at: r.handledAt.toISOString(), by: joined.handlerName, note: r.handlerNote }
        : null,
    })),
  };
}

/** Avancement d'un signalement, tel qu'inscrit au journal de l'administration. */
interface ReportState {
  status: ReportStatus;
  note: string;
}

/**
 * Traite (`resolved`), classe (`dismissed`) ou rouvre (`open`) un signalement, par `adminId`,
 * avec sa note. Refus 404 `NOT_FOUND`. Renvoie l'avancement d'avant et d'après (journal).
 */
export async function updateReport(
  db: Db,
  reportId: string,
  input: Required<UpdateReportInput>,
  adminId: string,
  now: Date,
): Promise<{ before: ReportState; after: ReportState }> {
  const open = input.status === 'open';
  const [before] = await db
    .select({ status: playerReports.status, note: playerReports.handlerNote })
    .from(playerReports)
    .where(eq(playerReports.id, reportId));
  if (!before) throw new GameError(404, 'NOT_FOUND');
  await db
    .update(playerReports)
    .set({
      status: input.status,
      handlerNote: input.note,
      handledAt: open ? null : now,
      handledBy: open ? null : adminId,
    })
    .where(eq(playerReports.id, reportId));
  return { before, after: { status: input.status, note: input.note } };
}
