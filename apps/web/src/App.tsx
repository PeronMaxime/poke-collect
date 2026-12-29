import { Suspense, useEffect, useSyncExternalStore } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { PublicContentDto } from '@poke/shared';
import { TutorialDialog } from './features/wiki/TutorialDialog';
import { rememberPlayedHere } from './lib/has-played';
import { lazyPage } from './lib/lazy';
import { accountSuspension, keys, meQuery } from './lib/queries';
import { usePokemonShadows } from './lib/pokemon-shadows';
import { CHANGELOG_PATH, pageTitle, RESET_PASSWORD_PATH } from './lib/site-pages';
import { ChangelogDialog, openChangelog } from './pages/ChangelogPage';
import { CreateProfilePage } from './pages/CreateProfilePage';
import { HomePage } from './pages/HomePage';
import { LEGAL_PATHS, LegalPage } from './pages/LegalPages';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { StarterPage } from './pages/StarterPage';
import { SuspendedPage } from './pages/SuspendedPage';

/** Écran d'accueil sans session, avec ses images : inutile à un joueur déjà connecté. */
const AuthPage = lazyPage(() => import('./pages/AuthPage').then((m) => m.AuthPage));

/** Chemin de l'adresse, suivi lors des changements faits avec `history` (événement popstate). */
function usePathname(): string {
  return useSyncExternalStore(
    (onChange) => {
      window.addEventListener('popstate', onChange);
      return () => window.removeEventListener('popstate', onChange);
    },
    () => window.location.pathname,
  );
}

/** Intervalle de vérification de la version du contenu (rappel de `/api/me`). */
const CONTENT_CHECK_MS = 5 * 60_000;

/** Compte suspendu : rappel de `/api/me` pour rouvrir le jeu à la fin de la suspension. */
const SUSPENSION_CHECK_MS = 60_000;

/** Prochain rappel de `/api/me` : en échec, toutes les 5 s (60 s si le compte est suspendu). */
function meRefetchInterval(state: { status: string; error: unknown; data: unknown }) {
  if (state.status === 'error') return accountSuspension(state.error) ? SUSPENSION_CHECK_MS : 5000;
  return state.data ? CONTENT_CHECK_MS : false;
}

/**
 * Le contenu est gardé sans limite de durée : il est rechargé seulement quand le serveur annonce
 * une autre version publiée (réponse 304 sans corps si l'ETag n'a pas changé).
 */
function useContentVersionWatch(serverVersion: number | null | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (serverVersion == null) return;
    const loaded = queryClient.getQueryData<PublicContentDto>(keys.content)?.versionId;
    if (loaded !== undefined && loaded !== serverVersion) {
      void queryClient.invalidateQueries({ queryKey: keys.content });
    }
  }, [queryClient, serverVersion]);
}

/**
 * Écran affiché, et par-dessus la popup des nouveautés (ouverte depuis n'importe quel écran) et
 * celle du tutoriel (ouverte au choix du premier starter).
 */
export function App() {
  return (
    <>
      <Screens />
      <ChangelogDialog />
      <TutorialDialog />
    </>
  );
}

/**
 * Aiguillage : lien de réinitialisation du mot de passe → nouveau mot de passe ; pages légales
 * (accessibles sans compte) ; compte suspendu → écran de suspension ; non connecté → connexion ; sans profil → création du dresseur ;
 * sinon → jeu. L'ancienne adresse des nouveautés ramène à l'accueil et ouvre leur popup.
 */
function Screens() {
  const me = useQuery({
    ...meQuery,
    // Après des essais ratés, on retente toutes les 5 s tant que le serveur ne répond pas. Connecté,
    // un rappel toutes les 5 min suffit à voir passer une nouvelle version du contenu.
    refetchInterval: (query) => meRefetchInterval(query.state),
  });
  useContentVersionWatch(me.data?.contentVersion);
  const pathname = usePathname();
  usePokemonShadows(me.data?.profile?.starterSpeciesId != null);
  const playing = me.data?.profile != null;
  useEffect(() => {
    if (playing) rememberPlayedHere();
  }, [playing]);
  useEffect(() => {
    document.title = pageTitle(pathname, playing);
  }, [pathname, playing]);
  useEffect(() => {
    if (pathname !== CHANGELOG_PATH) return;
    window.history.replaceState(null, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    openChangelog();
  }, [pathname]);

  if (pathname === RESET_PASSWORD_PATH) return <ResetPasswordPage />;
  if (LEGAL_PATHS.includes(pathname)) return <LegalPage pathname={pathname} />;
  const suspension = accountSuspension(me.error);
  if (suspension) return <SuspendedPage suspension={suspension} />;
  if (me.isPending) return <Loading />;
  // Écran plein seulement si le serveur n'a jamais répondu : un rechargement raté ne fait pas
  // disparaître le jeu (les données déjà reçues restent affichées, avec un bandeau).
  if (me.isError && me.data === undefined) {
    return (
      <div className="grid min-h-screen place-items-center px-4 text-center text-red-600">
        Impossible de joindre le serveur. Vérifie ta connexion, puis recharge la page.
      </div>
    );
  }
  if (!me.data) {
    return (
      <Suspense fallback={<Loading />}>
        <AuthPage />
      </Suspense>
    );
  }
  const banner = me.isError ? <ConnectionBanner /> : null;
  if (!me.data.profile) {
    return (
      <>
        {banner}
        <CreateProfilePage />
      </>
    );
  }
  if (me.data.profile.starterSpeciesId === null) {
    return (
      <>
        {banner}
        <StarterPage profile={me.data.profile} />
      </>
    );
  }
  return (
    <>
      {banner}
      <HomePage me={me.data} profile={me.data.profile} />
    </>
  );
}

/** Attente plein écran, avant de savoir quoi afficher. */
function Loading() {
  return <div className="grid min-h-screen place-items-center text-slate-500">Chargement…</div>;
}

/** Bandeau affiché tant que le rechargement du profil échoue : le jeu reste utilisable. */
function ConnectionBanner() {
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 bg-amber-500 px-4 py-1.5 text-center text-sm font-medium text-white shadow"
    >
      Connexion au serveur perdue, nouvel essai…
    </div>
  );
}
