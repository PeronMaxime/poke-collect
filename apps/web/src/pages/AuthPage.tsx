/**
 * Accueil sans session, à la façon d'un écran-titre : le logo dans le ciel, la fenêtre du compte
 * (inscription ou connexion) et une équipe qui marche au bas d'un paysage ; puis le jeu en images.
 * Chargé à la demande : un joueur connecté ne le télécharge pas.
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Logo } from '../components/Logo';
import { TrailTeam } from '../features/expeditions/ExpeditionTrail';
import { sceneUrls } from '../features/common/trailScenes';
import { hasPlayedHere } from '../lib/has-played';
import { fetchAuthConfig } from '../lib/queries';
import { AuthForm } from './auth/AuthForm';
import { GamePresentation } from './auth/GamePresentation';
import { FanDisclaimer, LegalLinks } from './LegalPages';

/** L'équipe en route : Pikachu, Évoli, Dracaufeu, Lucario, Noctali chromatique, Aligatueur. */
const TEAM = [
  { id: 'pikachu', speciesId: 25, formId: null, isShiny: false },
  { id: 'eevee', speciesId: 133, formId: null, isShiny: false },
  { id: 'charizard', speciesId: 6, formId: null, isShiny: false },
  { id: 'lucario', speciesId: 448, formId: null, isShiny: false },
  { id: 'umbreon', speciesId: 197, formId: null, isShiny: true },
  { id: 'feraligatr', speciesId: 160, formId: null, isShiny: false },
];

/** Écran d'accueil d'un visiteur : inscription, connexion et présentation du jeu. */
export function AuthPage() {
  const config = useQuery({ queryKey: ['config'], queryFn: () => fetchAuthConfig() });
  // Déjà venu jouer sur cet appareil : la connexion d'abord ; sinon l'inscription.
  const [initialMode] = useState<'sign-in' | 'sign-up'>(() =>
    hasPlayedHere() ? 'sign-in' : 'sign-up',
  );
  const { far, near } = sceneUrls('grassland');
  return (
    <main>
      <header className="relative border-b-4 border-ink px-4 pt-8 pb-32 md:pt-12 md:pb-40">
        <div aria-hidden="true">
          <div className="title-scene">
            <div className="trail" data-scene="grassland">
              <div className="trail-layer trail-far" style={{ backgroundImage: far }} />
              <div className="trail-layer trail-near" style={{ backgroundImage: near }} />
            </div>
          </div>
          {/* Agrandie avec le décor : les sprites y sont à leur taille d'origine. */}
          <div className="absolute inset-x-0 bottom-1 mx-auto max-w-96 origin-bottom md:bottom-3 md:scale-150">
            <TrailTeam team={TEAM} />
          </div>
        </div>
        <div className="relative text-center">
          <h1>
            <Logo className="text-[clamp(16px,5.4vw,60px)]" />
          </h1>
          <p className="mt-4 text-ink md:mt-6 md:text-lg dark:text-slate-100">
            Un jeu Pokémon de fan, gratuit, à jouer dans ton navigateur
          </p>
        </div>
        <section aria-label="Ton compte" className="relative mx-auto mt-6 max-w-sm">
          <AuthForm initialMode={initialMode} config={config.data} />
        </section>
      </header>
      <GamePresentation world={config.data?.world ?? null} />
      <footer className="mx-auto max-w-2xl space-y-2 px-4 pb-8 text-center text-xs text-slate-600 dark:text-slate-400">
        <p>
          <FanDisclaimer />
        </p>
        <LegalLinks />
      </footer>
    </main>
  );
}
