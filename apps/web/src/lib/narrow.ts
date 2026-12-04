/**
 * Écran étroit (téléphone) : sous le point de rupture `sm` de Tailwind (640 px). Pour les écrans
 * dessinés (salle du Musée, puits des souterrains) dont la disposition change, pas seulement les
 * classes : une simple classe `sm:` suffit ailleurs.
 */
import { useSyncExternalStore } from 'react';

/** Même seuil que `sm:` (640 px) : ce qui est étroit ici l'est aussi pour les classes. */
const NARROW = '(max-width: 639px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(NARROW);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Vrai sur un écran de moins de 640 px de large ; suit les changements (rotation, fenêtre). */
export const useNarrow = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(NARROW).matches);
