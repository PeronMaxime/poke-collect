/**
 * Bouton « Déposer » d'un objet du Musée, commun à la plaque de la salle et aux cases de la
 * vitrine : le dernier exemplaire du sac demande un second clic (« Le dernier ? »).
 */
import { SMALL_BUTTON } from '../buildings/BuildingParts';
import type { MuseumModel } from './useMuseumPage';

/** Expose `itemId` (nommé `name`) ; `className` règle la largeur selon l'endroit. */
export function DepositButton({
  m,
  itemId,
  name,
  className = '',
}: {
  m: MuseumModel;
  itemId: string;
  name: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`btn-primary ${SMALL_BUTTON} ${className}`}
      disabled={m.deposit.isPending}
      title={`Exposer ${name} au Musée (il quitte le sac pour toujours)`}
      onClick={() => m.onDeposit(itemId)}
    >
      {m.confirming === itemId ? 'Le dernier ?' : 'Déposer'}
    </button>
  );
}
