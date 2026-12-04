/**
 * Fenêtre de signalement à la modération : un motif à choisir et un contexte facultatif. Ouverte
 * depuis la fiche d'un autre dresseur ou sur un message de la discussion de guilde.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation } from '@tanstack/react-query';
import { REPORT_DETAILS_MAX, REPORT_REASON_LABELS } from '@poke/shared';
import type { ReportReason } from '@poke/shared';
import { Modal } from '../../components/ui';
import { errorText } from '../../lib/labels';

/**
 * Signalement de `title` (« Signaler Regis »), à monter seulement quand il s'ouvre : chaque
 * ouverture repart d'un formulaire vide. `send` envoie le signalement ; après l'envoi, la fenêtre
 * remercie le joueur et ne propose plus que de fermer.
 */
export function ReportDialog<R extends ReportReason>({
  title,
  subject,
  reasons,
  send,
  onClose,
}: {
  title: string;
  /** Ce qui est signalé, rappelé sous le titre (le message cité, par exemple). */
  subject?: ReactNode;
  /** Motifs proposés, dans l'ordre. */
  reasons: readonly R[];
  send: (input: { reason: R; details: string }) => Promise<unknown>;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<R | ''>('');
  const [details, setDetails] = useState('');
  const report = useMutation({ mutationFn: send });

  return (
    <Modal open onClose={onClose}>
      {report.isSuccess ? (
        <div className="space-y-4 text-center">
          <h2 className="text-lg font-semibold">Merci pour ton signalement</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            L’équipe du jeu va l’examiner. Tu ne recevras pas de réponse, et la personne signalée ne
            saura pas qui l’a signalée.
          </p>
          <button className="btn-primary" onClick={onClose}>
            Fermer
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (reason) report.mutate({ reason, details: details.trim() });
          }}
        >
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {subject}
          </div>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Motif</span>
            <select
              className="input w-full"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value as R)}
            >
              <option value="" disabled>
                Choisis un motif…
              </option>
              {reasons.map((r) => (
                <option key={r} value={r}>
                  {REPORT_REASON_LABELS[r]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">
              Contexte <span className="font-normal text-slate-500">(facultatif)</span>
            </span>
            <textarea
              className="input w-full"
              rows={4}
              maxLength={REPORT_DETAILS_MAX}
              placeholder="Ce qui s’est passé, quand, où…"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
          </label>
          {report.error && <p className="text-sm text-red-600">{errorText(report.error)}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-ghost" onClick={onClose}>
              Annuler
            </button>
            <button type="submit" className="btn-primary" disabled={!reason || report.isPending}>
              {report.isPending ? 'Envoi…' : 'Signaler'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
