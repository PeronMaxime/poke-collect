/**
 * Barre de navigation du Musée hors de la salle (téléphone, vitrine) : le bouton du plan, qui
 * l'ouvre en dessous, et, dans la salle d'une page à plusieurs alcôves, les flèches entre alcôves.
 * Remplace les panneaux de bois plantés dans la salle (`FloorSigns.tsx`), trop petits à toucher
 * sur un téléphone.
 */
import { useState } from 'react';
import { BRASS, BrassArrow, MuseumPlan } from './MuseumSign';
import type { SignModel } from './MuseumSign';

/** Plan et, si `withAlcoves` et qu'il y en a plusieurs, alcôve affichée et flèches (sans boucler). */
export function MuseumNavBar({ sign, withAlcoves }: { sign: SignModel; withAlcoves: boolean }) {
  const [planOpen, setPlanOpen] = useState(false);
  const { alcoveIndex, alcoves, openAlcove } = sign;
  return (
    <div className="@container">
      <div className="flex items-center justify-between gap-2">
        <div className="relative">
          <button
            type="button"
            className={`${BRASS} flex h-9 items-center gap-2 px-3 font-pixel text-[11px]`}
            aria-expanded={planOpen}
            aria-haspopup="true"
            title="Plan du Musée : choisir une salle"
            onClick={() => setPlanOpen((open) => !open)}
          >
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="-1 0 29 27"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M0 5l9-4 9 4 9-4v21l-9 4-9-4-9 4z" />
              <path d="M9 1v21M18 5v21" />
            </svg>
            Plan
          </button>
          {planOpen && <MuseumPlan sign={sign} below onClose={() => setPlanOpen(false)} />}
        </div>
        {withAlcoves && alcoves.length > 1 && (
          <div className="flex items-center gap-2">
            <BrassArrow
              direction={-1}
              label={`Alcôve précédente (alcôve ${alcoveIndex})`}
              disabled={alcoveIndex === 0}
              onClick={() => openAlcove(alcoveIndex - 1)}
              className="size-9"
            />
            <span className="font-pixel text-[10px] whitespace-nowrap" title="Alcôve affichée">
              {alcoveIndex + 1} / {alcoves.length}
            </span>
            <BrassArrow
              direction={1}
              label={`Alcôve suivante (alcôve ${alcoveIndex + 2})`}
              disabled={alcoveIndex === alcoves.length - 1}
              onClick={() => openAlcove(alcoveIndex + 1)}
              className="size-9"
            />
          </div>
        )}
      </div>
    </div>
  );
}
