/**
 * Page « Signalements » (Modération) : les dresseurs et les messages de guilde signalés par les
 * joueurs. Chaque signalement se traite (une mesure a été prise) ou se classe sans suite, avec une
 * note ; la fiche du joueur visé (suspension, renommage) et la suppression du message sont à un
 * clic. Chaque action est inscrite au journal.
 */
import { useState } from 'react';
import { REPORT_DETAILS_MAX, REPORT_REASON_LABELS } from '@poke/shared';
import type { ModerationReportDto, ReportStatus } from '@poke/shared';
import { ApiError } from '../lib/api';
import { formatDate } from '../lib/format';
import { moderationError, useModerationReports, useReportActions } from '../lib/moderation';
import { PlayerCardDialog } from './PlayersPage';

const STATUS_LABELS: Record<Exclude<ReportStatus, 'open'>, string> = {
  resolved: 'Traité',
  dismissed: 'Classé sans suite',
};

/** Message d'un refus ; `NOT_FOUND` désigne ici le signalement, pas un compte. */
function reportError(err: unknown): string {
  if (err instanceof ApiError && err.code === 'NOT_FOUND') return 'Ce signalement n’existe plus.';
  return moderationError(err);
}

/** Signalements à traiter ou déjà traités, et la fiche du joueur visé en surimpression. */
export function ReportsPage() {
  const [tab, setTab] = useState<'open' | 'closed'>('open');
  const [player, setPlayer] = useState<string | null>(null);
  const reports = useModerationReports(tab);
  const actions = useReportActions();
  const error = [actions.update, actions.deleteMessage].find((m) => m.isError)?.error;
  const openCount = reports.data?.openCount;

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Signalements</h1>
        <p className="text-sm text-slate-500">
          Dresseurs signalés depuis leur fiche, messages signalés dans la discussion d’une guilde.
          Le texte d’un message est gardé même s’il a été supprimé depuis. Ouvrir la fiche du joueur
          pour le suspendre ou le renommer, puis marquer le signalement comme traité.
        </p>
      </div>

      <div className="flex gap-2" role="tablist">
        {(
          [
            ['open', `À traiter${openCount !== undefined ? ` (${openCount})` : ''}`],
            ['closed', 'Traités'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'btn-primary' : 'btn-ghost'}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <p className="text-sm text-red-600">{reportError(error)}</p>}
      {reports.isPending && <p className="text-slate-500">Chargement…</p>}
      {reports.isError && <p className="text-red-600">{reportError(reports.error)}</p>}
      {reports.data?.reports.length === 0 && (
        <p className="card p-6 text-center text-slate-500">
          {tab === 'open' ? 'Aucun signalement à traiter.' : 'Aucun signalement traité.'}
        </p>
      )}
      <ul className="space-y-3">
        {reports.data?.reports.map((r) => (
          <ReportCard key={r.id} report={r} actions={actions} onOpenPlayer={setPlayer} />
        ))}
      </ul>

      {player && <PlayerCardDialog userId={player} onClose={() => setPlayer(null)} />}
    </div>
  );
}

/** Un signalement : qui, quoi, pourquoi, et ce qu'on en fait. */
function ReportCard({
  report: r,
  actions,
  onOpenPlayer,
}: {
  report: ModerationReportDto;
  actions: ReturnType<typeof useReportActions>;
  onOpenPlayer: (userId: string) => void;
}) {
  return (
    <li className="card space-y-3 p-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded bg-slate-500/10 px-1.5 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
          {r.kind === 'player' ? 'Dresseur' : 'Message'}
        </span>
        <span className="font-semibold">{REPORT_REASON_LABELS[r.reason]}</span>
        <span className="text-xs text-slate-500">
          {formatDate(r.createdAt)} · par {r.reporterName ?? 'un compte supprimé'}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-500">Visé :</span>
        <span className="font-medium">{r.targetName}</span>
        {r.targetCurrentName && (
          <span className="text-xs text-slate-500">(aujourd’hui {r.targetCurrentName})</span>
        )}
        {r.targetUserId ? (
          <button
            className="btn-ghost px-2 py-0.5 text-xs"
            onClick={() => onOpenPlayer(r.targetUserId!)}
          >
            Fiche du joueur
          </button>
        ) : (
          <span className="text-xs text-slate-500">(compte supprimé)</span>
        )}
        {r.openOnTarget > 1 && (
          <span className="rounded bg-red-500/10 px-1.5 py-0.5 text-[11px] text-red-600">
            {r.openOnTarget} signalements à traiter sur ce joueur
          </span>
        )}
      </div>

      {r.details && (
        <p className="text-sm break-words whitespace-pre-wrap">
          <span className="text-slate-500">Contexte : </span>
          {r.details}
        </p>
      )}

      {r.message && <ReportedMessage message={r.message} actions={actions} />}
      <ReportHandling report={r} actions={actions} />
    </li>
  );
}

/** Le message signalé, cité, et sa suppression s'il est encore dans la discussion. */
function ReportedMessage({
  message: m,
  actions,
}: {
  message: NonNullable<ModerationReportDto['message']>;
  actions: ReturnType<typeof useReportActions>;
}) {
  return (
    <div className="rounded-lg border border-slate-200 p-3 text-sm dark:border-slate-800">
      <p className="text-xs text-slate-500">
        Guilde {m.guildName} · {formatDate(m.createdAt)}
        {!m.present && ' · supprimé ou purgé depuis'}
      </p>
      <p className="break-words whitespace-pre-wrap">{m.body}</p>
      {m.present && m.guildId && (
        <button
          className="btn-ghost mt-2 px-2 py-1 text-xs text-red-600"
          disabled={actions.deleteMessage.isPending}
          onClick={() => actions.deleteMessage.mutate({ guildId: m.guildId!, messageId: m.id })}
        >
          Supprimer le message
        </button>
      )}
    </div>
  );
}

/** Traiter ou classer (avec une note), ou rouvrir un signalement déjà traité. */
function ReportHandling({
  report: r,
  actions,
}: {
  report: ModerationReportDto;
  actions: ReturnType<typeof useReportActions>;
}) {
  const [note, setNote] = useState('');
  const pending = actions.update.isPending;
  if (r.status !== 'open') {
    return (
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-sm dark:border-slate-800">
        <span className="font-medium">{STATUS_LABELS[r.status]}</span>
        <span className="text-xs text-slate-500">
          le {formatDate(r.handled?.at ?? null)} par {r.handled?.by ?? '?'}
        </span>
        {r.handled?.note && <span className="text-slate-600">· {r.handled.note}</span>}
        <button
          className="btn-ghost ml-auto px-2 py-1 text-xs"
          disabled={pending}
          onClick={() => actions.update.mutate({ id: r.id, status: 'open' })}
        >
          Rouvrir
        </button>
      </div>
    );
  }
  const close = (status: 'resolved' | 'dismissed') =>
    actions.update.mutate({ id: r.id, status, note: note.trim() });
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
      <input
        className="input min-w-48 flex-1 text-sm"
        placeholder="Note (facultative) : mesure prise, raison du classement…"
        maxLength={REPORT_DETAILS_MAX}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />
      <button className="btn-primary" disabled={pending} onClick={() => close('resolved')}>
        Traité
      </button>
      <button className="btn-ghost" disabled={pending} onClick={() => close('dismissed')}>
        Sans suite
      </button>
    </div>
  );
}
