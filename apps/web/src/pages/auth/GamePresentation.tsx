/**
 * Le jeu en images sous l'écran-titre de l'accueil : quatre captures, un titre et quelques mots
 * chacune, comme au dos d'une boîte de jeu.
 *
 * Les images (`assets/presentation/`) sont de vraies captures d'un compte de démonstration,
 * découpées sur le cadre de l'élément (coins transparents), une par thème ; seule celle du thème
 * affiché est téléchargée (l'autre est masquée et en chargement paresseux).
 */
import type { WorldSummary } from '@poke/game-core';
import battleDark from '../../assets/presentation/battle-dark.webp';
import battleLight from '../../assets/presentation/battle-light.webp';
import daycareDark from '../../assets/presentation/daycare-dark.webp';
import daycareLight from '../../assets/presentation/daycare-light.webp';
import expeditionsDark from '../../assets/presentation/expeditions-dark.webp';
import expeditionsLight from '../../assets/presentation/expeditions-light.webp';
import pokedexDark from '../../assets/presentation/pokedex-dark.webp';
import pokedexLight from '../../assets/presentation/pokedex-light.webp';

/** Une capture et sa légende. `size` : largeur et hauteur du fichier, qui réservent sa place. */
interface Screen {
  light: string;
  dark: string;
  size: [width: number, height: number];
  alt: string;
  title: string;
  text: string;
}

const EXPEDITIONS: Screen = {
  light: expeditionsLight,
  dark: expeditionsDark,
  size: [1086, 602],
  alt: 'Une équipe de six Pokémon traverse la Forêt de Jade.',
  title: 'Expéditions',
  text: 'Des captures et du butin, même jeu fermé.',
};

const BATTLES: Screen = {
  light: battleLight,
  dark: battleDark,
  size: [1124, 576],
  alt: 'Pharamp face au Léviator de Peter, Maître de la Ligue.',
  title: 'Combats',
  text: 'Champions d’arène, Conseil 4 et Maîtres, en temps réel.',
};

const DAYCARE: Screen = {
  light: daycareLight,
  dark: daycareDark,
  size: [1086, 979],
  alt: 'Métamorph et Dracaufeu à la pension, bientôt un œuf de Salamèche.',
  title: 'Pension',
  text: 'Des œufs à faire éclore, parfois chromatiques.',
};

/** Le Pokédex, légendé par le contenu publié (`null` : pas encore reçu, ou indisponible). */
const pokedex = (world: WorldSummary | null): Screen => ({
  light: pokedexLight,
  dark: pokedexDark,
  size: [1146, 885],
  alt: 'Les vingt premiers Pokémon du Pokédex de Kanto, un seul encore grisé.',
  title: 'Pokédex',
  text:
    world && world.regions.length > 1
      ? `${world.species} Pokémon, de ${world.regions[0]} à ${world.regions.at(-1)}.`
      : 'À compléter région par région.',
});

/** Les captures, sur deux colonnes, puis le reste du jeu en une ligne. */
export function GamePresentation({ world }: { world: WorldSummary | null }) {
  return (
    <section aria-label="Le jeu en images" className="mx-auto max-w-5xl px-4 py-10 md:py-14">
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-8">
        {[
          [EXPEDITIONS, pokedex(world)],
          [BATTLES, DAYCARE],
        ].map((column) => (
          <div key={column[0]!.title} className="space-y-10">
            {column.map((screen) => (
              <Screenshot key={screen.title} screen={screen} />
            ))}
          </div>
        ))}
      </div>
      <p className="mt-10 text-center">
        Et aussi : légendaires, donjons, arènes entre joueurs, guildes, souterrains, ferme à baies,
        musée, casino…
      </p>
    </section>
  );
}

/** Une capture sous son titre ; sa place est réservée avant son arrivée. */
function Screenshot({ screen }: { screen: Screen }) {
  const image = (src: string, theme: string) => (
    <img
      src={src}
      alt={screen.alt}
      width={screen.size[0]}
      height={screen.size[1]}
      loading="lazy"
      className={`h-auto w-full drop-shadow-[4px_4px_0_var(--win-shadow)] ${theme}`}
    />
  );
  return (
    <article>
      <h2>{screen.title}</h2>
      <p className="mt-1 mb-3">{screen.text}</p>
      {image(screen.light, 'dark:hidden')}
      {image(screen.dark, 'hidden dark:block')}
    </article>
  );
}
