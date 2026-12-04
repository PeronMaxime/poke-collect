/**
 * Vitrine du Musée : tous les objets de la page affichée en grille (alcôves confondues), chacun
 * avec son icône, son nom et, s'il n'est pas encore exposé, son stock du sac et le bouton
 * « Déposer ». Plus rapide que la salle pour déposer beaucoup d'objets, et lisible sur téléphone.
 */
import type { MuseumPageView } from '@poke/game-core';
import { itemIcon, itemName } from '../../lib/labels';
import { StateTag } from '../buildings/BuildingParts';
import { DepositButton } from './DepositButton';
import { MuseumNavBar } from './MuseumNavBar';
import { RoomSign } from './MuseumSign';
import type { MuseumModel } from './useMuseumPage';

/** La page `page` en vitrine, sous son panneau et le plan du Musée. */
export function MuseumShowcase({ m, page }: { m: MuseumModel; page: MuseumPageView }) {
  return (
    <section className="space-y-3" aria-label={`Vitrine ${page.title}`}>
      <RoomSign sign={m.sign} docked />
      <MuseumNavBar sign={m.sign} withAlcoves={false} />
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2">
        {page.itemIds.map((itemId) => (
          <ShowcaseItem key={itemId} m={m} itemId={itemId} />
        ))}
      </ul>
    </section>
  );
}

/** Case d'un objet : en couleur et cadre doré s'il est exposé, grisé sinon. */
function ShowcaseItem({ m, itemId }: { m: MuseumModel; itemId: string }) {
  const shown = m.sign.deposited.has(itemId);
  const stock = m.held(itemId);
  const name = itemName(m.ctx, itemId);
  return (
    <li
      className={`tile flex flex-col items-center gap-1.5 p-2 text-center ${shown ? 'border-[#c9a24a]' : ''}`}
    >
      <div className="sprite-well size-14">
        <img
          src={itemIcon(m.ctx, itemId)}
          alt=""
          className={`size-10 [image-rendering:pixelated] ${shown ? '' : 'opacity-55 grayscale'}`}
        />
      </div>
      <span className="text-sm leading-tight font-semibold break-words">{name}</span>
      <div className="mt-auto flex w-full flex-col items-center gap-1">
        {shown ? (
          <StateTag tone="ok">Exposé</StateTag>
        ) : (
          <>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Dans ton sac : {stock}
            </span>
            {stock > 0 && <DepositButton m={m} itemId={itemId} name={name} className="w-full" />}
          </>
        )}
      </div>
    </li>
  );
}
