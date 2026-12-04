import { sql } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth';
import { guilds } from './guilds';

/**
 * Signalements des joueurs : un dresseur, ou un message de la discussion d'une guilde. Les noms et
 * le texte du message sont copiés au moment du signalement : la modération lit ce qui a été vu,
 * même si le message a été supprimé ou purgé, ou le dresseur renommé.
 */
export const playerReports = pgTable(
  'player_reports',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Auteur ; null si son compte a été supprimé depuis. */
    reporterId: text('reporter_id').references(() => users.id, { onDelete: 'set null' }),
    /** Compte visé ; null s'il a été supprimé depuis. */
    targetUserId: text('target_user_id').references(() => users.id, { onDelete: 'set null' }),
    /** Nom du dresseur visé au moment du signalement. */
    targetName: text('target_name').notNull(),
    /** Motif (`REPORT_REASONS` de `@poke/shared`, validé par la route). */
    reason: text('reason').notNull(),
    details: text('details').notNull().default(''),
    /** Message signalé (pas de clé étrangère : il peut être supprimé ou purgé) ; null : un dresseur. */
    messageId: uuid('message_id'),
    messageBody: text('message_body'),
    messageCreatedAt: timestamp('message_created_at', { withTimezone: true }),
    guildId: uuid('guild_id').references(() => guilds.id, { onDelete: 'set null' }),
    guildName: text('guild_name'),
    /** `open` : à traiter ; `resolved` : traité ; `dismissed` : classé sans suite. */
    status: text('status').$type<'open' | 'resolved' | 'dismissed'>().notNull().default('open'),
    handledAt: timestamp('handled_at', { withTimezone: true }),
    handledBy: text('handled_by').references(() => users.id, { onDelete: 'set null' }),
    handlerNote: text('handler_note').notNull().default(''),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Liste de l'admin : ouverts (ou traités), les plus récents d'abord.
    index('player_reports_status').on(t.status, t.createdAt),
    // Limite par jour et doublons : les signalements récents d'un joueur.
    index('player_reports_reporter').on(t.reporterId, t.createdAt),
    index('player_reports_target')
      .on(t.targetUserId)
      .where(sql`${t.status} = 'open'`),
  ],
);
