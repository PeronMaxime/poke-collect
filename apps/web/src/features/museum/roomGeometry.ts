/**
 * Géométrie de la salle du Musée : les alcôves (une page découpée en cercles de 12 objets au plus),
 * la place de chaque piédestal sur le cercle de l'estrade vu en perspective, et les faces des
 * piédestaux en fausse 3D. Fonctions pures, en unités de la scène : 960 de large, la hauteur
 * suivant la place disponible (`roomLayout`).
 */

/** Largeur de la scène, en unités ; la scène occupe toute la largeur de la colonne. */
export const SCENE_WIDTH = 960;

/** Nombre d'objets au plus sur un cercle ; une page plus grande a plusieurs alcôves. */
const ROOM_SIZE = 12;

/** Abscisse du point de fuite de la salle (au milieu). */
export const VANISH_X = 480;
const TAU = Math.PI * 2;

/** Ellipse au sol, vue en perspective. */
export interface FloorEllipse {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

/** Disposition d'une salle d'une hauteur donnée : bas du mur du fond, estrade, cercle. */
export interface RoomLayout {
  height: number;
  /** Bas du mur du fond, où commence le parquet. */
  wallBottom: number;
  dais: FloorEllipse;
  ring: FloorEllipse;
}

/**
 * Profondeur du sol visible, du bas du mur au bas de la scène : estrade, piédestaux et plaque de
 * l'objet de devant. Le mur prend le reste, entre ses bornes : quand la place manque, le sol remonte
 * et le mur rétrécit (le panneau de la salle et les piédestaux du fond s'y tiennent encore).
 */
const FLOOR_DEPTH = 342;
const WALL = { min: 225, max: 400 };

/** Hauteurs de scène possibles, en unités (au-delà, la scène défile ou laisse du vide). */
export const SCENE_HEIGHTS = { min: WALL.min + FLOOR_DEPTH, max: WALL.max + FLOOR_DEPTH };

/** Disposition de la salle pour une hauteur voulue (bornée par `SCENE_HEIGHTS`). */
export function roomLayout(height: number): RoomLayout {
  const wallBottom = Math.round(Math.min(WALL.max, Math.max(WALL.min, height - FLOOR_DEPTH)));
  const dais = { cx: 480, cy: wallBottom + 128, rx: 440, ry: 122 };
  return {
    height: wallBottom + FLOOR_DEPTH,
    wallBottom,
    dais,
    ring: { cx: 480, cy: dais.cy, rx: 352, ry: 100 },
  };
}

/**
 * Alcôves d'une page : ses objets en cercles de `size` au plus, aussi pleins que possible sauf le
 * dernier (63 objets : 5 cercles de 11 puis un de 8). Une page vide n'a pas d'alcôve.
 */
export function pageAlcoves(itemIds: readonly string[], size = ROOM_SIZE): string[][] {
  const parts = Math.ceil(itemIds.length / size);
  const per = Math.ceil(itemIds.length / Math.max(parts, 1));
  return Array.from({ length: parts }, (_, k) => itemIds.slice(k * per, (k + 1) * per));
}

/** Angle entre deux piédestaux voisins d'un cercle de `count` objets. */
const stepOf = (count: number) => TAU / Math.max(count, 1);

/** Objet devant le joueur (en bas du cercle) quand le cercle a tourné de `angle` radians. */
export function frontIndex(count: number, angle: number): number {
  if (count <= 0) return 0;
  const i = Math.round(-angle / stepOf(count)) % count;
  return (i + count) % count;
}

/** Angle calé sur le piédestal le plus proche (fin d'un glisser). */
export const snapAngle = (count: number, angle: number) =>
  Math.round(angle / stepOf(count)) * stepOf(count);

/** Angle qui amène l'objet `index` devant, par le plus court chemin depuis `angle`. */
export function angleToFront(count: number, index: number, angle: number): number {
  const target = -index * stepOf(count);
  let delta = (((target - angle) % TAU) + TAU) % TAU;
  if (delta > Math.PI) delta -= TAU;
  return angle + delta;
}

/** Angle après un cran de rotation (`direction` : +1 ou -1) depuis le piédestal le plus proche. */
export const angleAfterTurn = (count: number, angle: number, direction: number) =>
  snapAngle(count, angle) + direction * stepOf(count);

/** Place d'un piédestal : pied au sol (x, y), échelle due à la profondeur, côté tourné. */
export interface PedestalSpot {
  index: number;
  x: number;
  y: number;
  scale: number;
  /** > 0 : à gauche du point de fuite, on voit sa face droite ; < 0 : sa face gauche. */
  side: number;
}

/** Piédestaux d'un cercle de `count` objets tourné de `angle`, du fond vers le devant. */
export function ringSpots(ring: FloorEllipse, count: number, angle: number): PedestalSpot[] {
  return Array.from({ length: count }, (_, index) => {
    const theta = angle + index * stepOf(count);
    const x = ring.cx + ring.rx * Math.sin(theta);
    const depth = (Math.cos(theta) + 1) / 2; // 1 devant, 0 au fond
    return {
      index,
      x,
      y: ring.cy + ring.ry * Math.cos(theta),
      scale: 1 + 0.5 * depth,
      side: Math.max(-1, Math.min(1, (VANISH_X - x) / 360)),
    };
  }).sort((a, b) => a.y - b.y);
}

/** Faces visibles d'un bloc : points de polygones SVG. */
interface BlockFaces {
  front: string;
  top: string;
  side: string;
}

const n1 = (v: number) => v.toFixed(1);
const pts = (list: [number, number][]) => list.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');

/**
 * Bloc à base carrée en perspective oblique : centre de son empreinte à la hauteur `cy`, côté `w`,
 * hauteur `h`. Le dessus fuit vers le haut, et vers le point de fuite selon `side`.
 */
function block(cy: number, w: number, h: number, side: number) {
  const ox = (side * w) / 4;
  const oy = -w / 4;
  const fx = -ox / 2;
  const L = fx - w / 2;
  const R = fx + w / 2;
  const B = cy - oy / 2;
  const T = B - h;
  const E = side >= 0 ? R : L;
  const faces: BlockFaces = {
    front: pts([
      [L, T],
      [R, T],
      [R, B],
      [L, B],
    ]),
    top: pts([
      [L, T],
      [R, T],
      [R + ox, T + oy],
      [L + ox, T + oy],
    ]),
    side: pts([
      [E, T],
      [E + ox, T + oy],
      [E + ox, B + oy],
      [E, B],
    ]),
  };
  return { faces, L, R, T, B, E, ox, oy, fx };
}

/** Dessin d'un piédestal de pierre, pied avant au point (0, 0), à l'échelle 1. */
export interface PedestalShapes {
  plinth: BlockFaces;
  shaft: BlockFaces;
  capital: BlockFaces;
  /** Joints des assises du fût et du socle, et une fissure (chemins SVG). */
  joints: string;
  crack: string;
  /** Abscisse de la plaque de laiton du socle. */
  plateX: number;
}

/** Hauteur du dessus du chapiteau, où l'objet est posé. */
export const PEDESTAL_TOP = -70;

/** Socle, fût en trois assises aux joints décalés, chapiteau. */
export function pedestalShapes(side: number): PedestalShapes {
  const plinth = block(-6, 58, 9, side);
  const s = block(-15, 32, 42, side);
  const capital = block(-57, 50, 8, side);
  const h = (s.B - s.T) / 3;
  const rows = [1, 2].map((k) => {
    const y = s.T + h * k;
    // Joint de la face avant, puis celui de la face de côté, qui part de son arête (à gauche ou à
    // droite selon `side`) : enchaînés, le trait traverserait la face avant en biais.
    return `M${n1(s.L)} ${n1(y)}H${n1(s.R)}M${n1(s.E)} ${n1(y)}L${n1(s.E + s.ox)} ${n1(y + s.oy)}`;
  });
  const vertical = [
    [s.fx - 5, s.T, s.T + h],
    [s.fx + 8, s.T + h, s.T + 2 * h],
    [s.fx - 9, s.T + 2 * h, s.B],
    [plinth.fx + 6, plinth.T, plinth.B],
  ].map(([x, a, b]) => `M${n1(x!)} ${n1(a!)}V${n1(b!)}`);
  return {
    plinth: plinth.faces,
    shaft: s.faces,
    capital: capital.faces,
    joints: [...rows, ...vertical].join(''),
    crack: `M${n1(s.fx + 11)} ${n1(s.T + 3)}l-3 5l2 3l-3 5`,
    plateX: plinth.fx - 18,
  };
}

/** Dalles de l'estrade : traits du cercle intérieur (`inner` × le rayon) au bord (chemin SVG). */
export function daisSlabs(dais: FloorEllipse, inner: number): string {
  return Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * TAU;
    const at = (k: number) =>
      `${n1(dais.cx + dais.rx * k * Math.sin(a))} ${n1(dais.cy + dais.ry * k * Math.cos(a))}`;
    return `M${at(inner)}L${at(1)}`;
  }).join('');
}
