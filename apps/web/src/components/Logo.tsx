/**
 * Le titre du jeu, « DEXPEDITION » en jaune à ombre rouge avec sa mention « BÊTA » : en-tête du
 * jeu et écrans d'avant la connexion.
 */

/** Le logo ; sa taille se règle avec une classe de texte (`text-lg`…), la mention la suit. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`relative inline-block font-pixel text-[#f8d030] [text-shadow:.16em_.16em_0_#d83828] ${className}`}
    >
      DEXPEDITION
      {/* Hors du flux : le titre reste centré. */}
      <span className="absolute bottom-1/2 left-full ml-[.85em] -rotate-12 text-[.5em] leading-none text-[#ff5040] [text-shadow:.11em_.11em_0_#10203a]">
        BÊTA
      </span>
    </span>
  );
}
