/**
 * Panneaux de bois plantés dans le parquet, au premier plan de la salle du Musée : à gauche la
 * pancarte du plan du Musée, à droite les flèches (côte à côte) vers l'alcôve voisine.
 * Chaque planche a une épaisseur qui fuit vers le point de fuite, comme les piédestaux. Fonctions
 * pures, en unités de la scène, calées sur le bas de la salle.
 */
import type { RoomLayout } from './roomGeometry';

/** Rectangle en unités de la scène (zone cliquable d'un panneau). */
export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Une face d'une planche : points SVG ; `lit` pour le dessus (plus clair), sinon un côté. */
interface BoardFace {
  points: string;
  lit: boolean;
}

/** Planche en épaisseur : faces d'épaisseur à dessiner d'abord, puis la face avant. */
interface Board {
  faces: BoardFace[];
  front: string;
}

/** Panneau planté : poteau, planches, ombre au sol et zones. */
export interface Signpost {
  post: Board;
  boards: Board[];
  shadow: { cx: number; cy: number; rx: number; ry: number };
  /**
   * Par planche, dans l'ordre de `boards` : le rectangle de sa face avant et sa zone cliquable
   * (épaisseur et poteau compris).
   */
  panels: Box[];
  hits: Box[];
}

type Point = [number, number];

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const pts = (list: Point[]) => list.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');

/** Épaisseur des planches : vers le haut, et vers le point de fuite selon le côté de la salle. */
const DEPTH = { x: 7, y: -6 };
/** Le pied des poteaux, au-dessus du bas de la salle. */
const GROUND = 14;

/** Taille d'une flèche des alcôves : longueur, pointe, épaisseur de la hampe et de la pointe. */
const ARROW = { length: 64, head: 26, shaft: 18, headHeight: 40 };
/** Centre des deux places des flèches (gauche, droite) et hauteur au-dessus du sol. */
const ARROW_SLOTS = { left: 786, right: 872, lift: 62 };

/** Épaisseur des flèches, plus fines que la pancarte. */
const ARROW_DEPTH = { x: 5, y: -4 };

/**
 * Planche convexe de contour `outline` (sens des aiguilles d'une montre à l'écran) épaissie de
 * (`ox`, `oy`) : on ne garde que les faces d'épaisseur tournées vers le joueur (normale sortante
 * dans le sens de l'épaisseur), qui ne se recouvrent pas.
 */
function extrude(outline: Point[], ox: number, oy: number): Board {
  const faces = outline.flatMap(([x1, y1], i) => {
    const [x2, y2] = outline[(i + 1) % outline.length]!;
    const [dx, dy] = [x2 - x1, y2 - y1];
    // Normale sortante (dy, -dx) : la face se voit si l'épaisseur part de son côté.
    if (dy * ox - dx * oy <= 0) return [];
    return [
      {
        points: pts([
          [x1, y1],
          [x2, y2],
          [x2 + ox, y2 + oy],
          [x1 + ox, y1 + oy],
        ]),
        lit: Math.abs(dx) > Math.abs(dy),
      },
    ];
  });
  return { faces, front: pts(outline) };
}

const rect = (x: number, y: number, width: number, height: number): Point[] => [
  [x, y],
  [x + width, y],
  [x + width, y + height],
  [x, y + height],
];

/**
 * Contour d'une vraie flèche (hampe puis pointe triangulaire), de longueur `length`, centrée sur
 * (`cx`, `cy`), pointant vers la gauche (-1) ou la droite (+1).
 */
function arrowOutline(cx: number, cy: number, direction: number): Point[] {
  const { length, head, shaft, headHeight } = ARROW;
  // Flèche vers la droite, puis retournée au besoin (le contour reste dans le même sens).
  const right: Point[] = [
    [-length / 2, -shaft / 2],
    [length / 2 - head, -shaft / 2],
    [length / 2 - head, -headHeight / 2],
    [length / 2, 0],
    [length / 2 - head, headHeight / 2],
    [length / 2 - head, shaft / 2],
    [-length / 2, shaft / 2],
  ];
  const outline = direction > 0 ? right : right.map(([x, y]): Point => [-x, y]).reverse();
  return outline.map(([x, y]) => [cx + x, cy + y]);
}

/**
 * Flèche plantée en bas à droite, vers l'alcôve précédente (-1, place de gauche) ou suivante (+1,
 * place de droite) : planche en forme de flèche sur un petit poteau.
 */
export function alcoveArrow(layout: RoomLayout, direction: number): Signpost {
  const ground = layout.height - GROUND;
  const cx = direction < 0 ? ARROW_SLOTS.left : ARROW_SLOTS.right;
  const cy = ground - ARROW_SLOTS.lift;
  const ox = -ARROW_DEPTH.x;
  const panel = {
    x: cx - ARROW.length / 2,
    y: cy - ARROW.headHeight / 2,
    width: ARROW.length,
    height: ARROW.headHeight,
  };
  const postTop = cy + ARROW.shaft / 2;
  return {
    post: extrude(rect(cx - 5, postTop, 10, ground - postTop), ox, ARROW_DEPTH.y),
    boards: [extrude(arrowOutline(cx, cy, direction), ox, ARROW_DEPTH.y)],
    shadow: { cx, cy: ground, rx: 24, ry: 6 },
    panels: [panel],
    hits: [
      {
        x: panel.x + ox,
        y: panel.y + ARROW_DEPTH.y,
        width: panel.width - ox,
        height: ground - panel.y - ARROW_DEPTH.y,
      },
    ],
  };
}

/** Pancarte du plan du Musée, plantée en bas à gauche, et le centre de son texte. */
export function planSign(layout: RoomLayout): Signpost & { label: { x: number; y: number } } {
  const ground = layout.height - GROUND;
  const board = { x: 40, y: ground - 106, width: 156, height: 56 };
  const ox = DEPTH.x;
  return {
    post: extrude(
      rect(111, board.y + board.height, 14, ground - board.y - board.height),
      ox,
      DEPTH.y,
    ),
    boards: [extrude(rect(board.x, board.y, board.width, board.height), ox, DEPTH.y)],
    shadow: { cx: 124, cy: ground, rx: 46, ry: 8 },
    panels: [board],
    hits: [
      {
        x: board.x,
        y: board.y + DEPTH.y,
        width: board.width + ox,
        height: ground - board.y - DEPTH.y,
      },
    ],
    label: { x: board.x + 96, y: board.y + board.height / 2 },
  };
}
