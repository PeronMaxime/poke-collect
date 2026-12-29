/**
 * Fond du bandeau d'une zone (carte, départ, retour) ou d'un dresseur qui s'y trouve : son image si l'admin en a mis une, sinon le
 * paysage de son habitat, le même que celui de l'expédition en cours, mais fixe.
 */
import type { Zone } from '@poke/content';
import { habitatScene, sceneUrls } from './trailScenes';

/** À poser en premier dans un bandeau en `relative`, dont il occupe toute la surface. */
export function ZoneBackdrop({ zone }: { zone: Pick<Zone, 'image' | 'habitat'> }) {
  if (zone.image) {
    return (
      <img
        src={zone.image}
        alt=""
        className="absolute inset-0 h-full w-full object-cover dark:brightness-75"
      />
    );
  }
  const { far, near } = sceneUrls(habitatScene(zone.habitat));
  return (
    <span
      aria-hidden
      // Calé en bas, à la taille du chemin animé ; agrandi si le bandeau est plus haut que lui.
      className="absolute inset-0 bg-[length:auto_max(100%,96px)] bg-bottom bg-repeat-x dark:brightness-[.88]"
      style={{ backgroundImage: `${near}, ${far}` }}
    />
  );
}
