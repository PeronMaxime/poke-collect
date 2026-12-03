import { z } from 'zod';

/**
 * Signalements : un joueur signale un autre dresseur (depuis sa fiche) ou un message de la
 * discussion de sa guilde ; la modération les lit et les traite dans l'admin (routes
 * `/api/admin/moderation/reports`).
 */

/** Motifs d'un signalement, dans l'ordre du menu déroulant. */
export const REPORT_REASONS = [
  'offensive_name',
  'harassment',
  'inappropriate',
  'spam',
  'cheating',
  'other',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Motifs proposés pour un message : le nom et la triche visent un dresseur, pas un message. */
export const MESSAGE_REPORT_REASONS = [
  'harassment',
  'inappropriate',
  'spam',
  'other',
] as const satisfies readonly ReportReason[];

/** Libellé de chaque motif, le même dans le jeu et dans l'admin. */
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  offensive_name: 'Nom de dresseur inapproprié',
  harassment: 'Harcèlement ou insultes',
  inappropriate: 'Contenu choquant ou inapproprié',
  spam: 'Spam ou publicité',
  cheating: 'Triche ou exploitation d’un bug',
  other: 'Autre',
};

/** Longueur maximale du contexte libre d'un signalement. */
export const REPORT_DETAILS_MAX = 500;

const detailsSchema = z
  .string()
  .trim()
  .max(REPORT_DETAILS_MAX, `Au plus ${REPORT_DETAILS_MAX} caractères`)
  .default('');

/** Signaler un dresseur (désigné par son nom dans l'adresse) : motif et contexte facultatif. */
export const reportPlayerInputSchema = z.object({
  reason: z.enum(REPORT_REASONS),
  details: detailsSchema,
});

export type ReportPlayerInput = z.input<typeof reportPlayerInputSchema>;

/** Signaler un message de la discussion de sa guilde : motif et contexte facultatif. */
export const reportMessageInputSchema = z.object({
  reason: z.enum(MESSAGE_REPORT_REASONS),
  details: detailsSchema,
});

export type ReportMessageInput = z.input<typeof reportMessageInputSchema>;

/** Avancement d'un signalement : à traiter, traité (une mesure a été prise), ou classé sans suite. */
export const REPORT_STATUSES = ['open', 'resolved', 'dismissed'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Liste des signalements de l'admin : à traiter, ou déjà traités (les deux issues). */
export const moderationReportQuerySchema = z.object({
  status: z.enum(['open', 'closed']).default('open'),
});

/** Traiter, classer ou rouvrir un signalement, avec une note facultative de la modération. */
export const updateReportInputSchema = z.object({
  status: z.enum(REPORT_STATUSES),
  note: z.string().trim().max(REPORT_DETAILS_MAX).default(''),
});

export type UpdateReportInput = z.input<typeof updateReportInputSchema>;

/** Un signalement vu par la modération. */
export interface ModerationReportDto {
  id: string;
  /** Un dresseur (depuis sa fiche), ou un message de guilde. */
  kind: 'player' | 'message';
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  createdAt: string;
  /** Compte visé ; null s'il a été supprimé depuis. */
  targetUserId: string | null;
  /** Nom du dresseur visé au moment du signalement. */
  targetName: string;
  /** Son nom aujourd'hui, s'il a changé (renommé) ; null sinon ou si le compte n'existe plus. */
  targetCurrentName: string | null;
  /** Auteur du signalement (nom actuel) ; null si son compte a été supprimé. */
  reporterName: string | null;
  /** Message signalé : copie de son texte (gardée même s'il est supprimé ou purgé). */
  message: {
    id: string;
    body: string;
    createdAt: string;
    guildId: string | null;
    guildName: string;
    /** Le message est encore dans la discussion. */
    present: boolean;
  } | null;
  /** Signalements encore ouverts sur le même dresseur (celui-ci compris). */
  openOnTarget: number;
  /** Traitement : date, nom de l'administrateur et note ; null tant qu'il est ouvert. */
  handled: { at: string; by: string | null; note: string } | null;
}

/** Liste des signalements de l'admin, et le nombre de signalements à traiter. */
export interface ModerationReportsResponse {
  reports: ModerationReportDto[];
  openCount: number;
}
