/**
 * Nouveautés (changelog), en popup ouverte depuis n'importe quel écran, même sans être connecté.
 * Les entrées elles-mêmes sont dans `releases.ts`, téléchargé à part juste après l'ouverture du
 * jeu (plusieurs dizaines de Ko de texte, inutiles au premier affichage) : la pastille « nouveau »
 * apparaît quand il est arrivé.
 */
import { useSyncExternalStore } from 'react';
import { Modal } from '../components/ui';
import { LAUNCH_DIALOG_CLASS, ResultFrame } from '../features/common/dialogParts';
import type { Release } from './releases';

/** Ancienne adresse de la page des nouveautés : ouvre la popup (liens déjà partagés). */
export const CHANGELOG_PATH = '/nouveautes';

/** Dernière mise à jour vue par le joueur sur cet appareil (date de l'entrée du haut). */
const SEEN_KEY = 'dexpedition.changelogSeen';

/** Vrai si l'entrée du haut de `releases` n'a pas encore été vue sur cet appareil. */
function readUnseen(releases: readonly Release[]): boolean {
  const latest = releases[0]?.date;
  try {
    return !!latest && localStorage.getItem(SEEN_KEY) !== latest;
  } catch {
    return false;
  }
}

/** Retient l'entrée du haut de `releases` comme vue. */
function markSeen(releases: readonly Release[]) {
  const latest = releases[0]?.date;
  try {
    if (latest) localStorage.setItem(SEEN_KEY, latest);
  } catch {
    // Stockage indisponible (navigation privée) : l'indicateur reviendra au prochain chargement.
  }
}

/**
 * État partagé de la popup : ouverte ou non, dernière mise à jour pas encore vue, et les entrées
 * (`null` tant que `releases.ts` n'est pas arrivé).
 */
let state: { open: boolean; unseen: boolean; releases: readonly Release[] | null } = {
  open: false,
  unseen: false,
  releases: null,
};
const listeners = new Set<() => void>();

function setState(next: Partial<typeof state>) {
  state = { ...state, ...next };
  for (const l of listeners) l();
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

/** Entrées du journal, téléchargées une fois ; un échec (réseau) laisse réessayer. */
let pending: Promise<readonly Release[]> | null = null;
function loadReleases(): Promise<readonly Release[]> {
  pending ??= import('./releases').then(
    ({ RELEASES }) => {
      // Ouverte avant l'arrivée des entrées : elles sont vues dès qu'elles s'affichent.
      if (state.open) markSeen(RELEASES);
      setState({ releases: RELEASES, unseen: !state.open && readUnseen(RELEASES) });
      return RELEASES;
    },
    (err: unknown) => {
      pending = null;
      throw err;
    },
  );
  return pending;
}
// Dès l'ouverture du jeu, en parallèle : de quoi allumer la pastille sans attendre un clic.
loadReleases().catch(() => {});

/** Ouvre la popup des nouveautés, et marque la dernière mise à jour comme vue. */
export function openChangelog() {
  if (state.releases) markSeen(state.releases);
  else loadReleases().catch(() => {});
  setState({ open: true, unseen: false });
}

/** Vrai tant que le joueur n'a pas ouvert les nouveautés depuis la dernière mise à jour. */
export function useUnseenChangelog(): boolean {
  return useSyncExternalStore(subscribe, () => state.unseen);
}

const close = () => setState({ open: false });

/** Popup des nouveautés, posée une fois à la racine de l'application. */
export function ChangelogDialog() {
  const open = useSyncExternalStore(subscribe, () => state.open);
  const releases = useSyncExternalStore(subscribe, () => state.releases);
  return (
    <Modal closeButton={false} open={open} onClose={close} wide className={LAUNCH_DIALOG_CLASS}>
      <ResultFrame
        title="Nouveautés"
        onClose={close}
        footer={
          <button className="btn-primary px-6 py-3" onClick={close}>
            Fermer
          </button>
        }
      >
        <div className="space-y-6 text-sm leading-relaxed">
          {!releases && <p className="text-slate-500">Chargement…</p>}
          {releases?.map((release) => (
            <section
              key={release.date + release.title}
              className="space-y-3 border-t border-slate-200 pt-6 first-of-type:border-t-0 first-of-type:pt-0 dark:border-slate-800"
            >
              <h3 className="text-lg font-bold">
                {release.title}{' '}
                <span className="text-sm font-normal text-slate-500">— {release.date}</span>
              </h3>
              {release.changes.map(({ section, items }) => (
                <div key={section}>
                  <h4 className="font-medium">{section}</h4>
                  <ul className="list-disc space-y-1 pl-5">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          ))}
        </div>
      </ResultFrame>
    </Modal>
  );
}
