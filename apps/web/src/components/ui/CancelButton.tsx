import { useState } from 'react';

/**
 * Bouton d'annulation à confirmer.
 */

/** Bouton d'annulation à deux temps : un premier clic demande confirmation. */
export function CancelButton({
  label,
  trigger = 'Annuler',
  pending,
  onConfirm,
  className = '',
}: {
  /** Bouton de confirmation. */
  label: string;
  /** Premier bouton, qui demande confirmation. */
  trigger?: string;
  pending: boolean;
  onConfirm: () => void;
  /** Classes ajoutées aux boutons (taille). */
  className?: string;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button
        className={`btn-ghost ${className}`}
        disabled={pending}
        onClick={() => setConfirming(true)}
      >
        {trigger}
      </button>
    );
  }
  return (
    <span className="flex items-center gap-2">
      <button className={`btn-danger ${className}`} disabled={pending} onClick={onConfirm}>
        {pending ? 'Annulation…' : label}
      </button>
      <button
        className={`btn-ghost ${className}`}
        disabled={pending}
        onClick={() => setConfirming(false)}
      >
        Non
      </button>
    </span>
  );
}
