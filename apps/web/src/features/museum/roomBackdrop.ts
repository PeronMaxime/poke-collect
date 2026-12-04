/**
 * Décor de la salle du Musée, dessiné pour sa hauteur : plafond, mur du fond (corniche, lambris,
 * tableaux), murs latéraux qui fuient, parquet dont les lames convergent vers le point de fuite,
 * lustres et faisceaux de lumière. Liste de formes à dessiner dans l'ordre (fonction pure).
 */
import { SCENE_WIDTH, VANISH_X } from './roomGeometry';
import type { RoomLayout } from './roomGeometry';

/** Une forme du décor ; `fill` en `grad:<nom>` désigne un dégradé défini par la scène. */
export type BackdropShape =
  | { kind: 'polygon'; points: string; fill: string }
  | { kind: 'rect'; x: number; y: number; width: number; height: number; fill: string }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: string; width: number }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill: string };

/** Bords du mur du fond, haut du mur (bas du plafond) et hauteur du lambris. */
const BACK = { left: 90, right: 870, top: 24, wainscot: 70 };
/** Le point de fuite est à cette hauteur au-dessus du bas du mur. */
const HORIZON = 70;
const PLANK = 52;

const n1 = (v: number) => Math.round(v * 10) / 10;
const pts = (list: [number, number][]) => list.map(([x, y]) => `${n1(x)},${n1(y)}`).join(' ');

/** Formes du décor, du fond vers l'avant. */
export function roomBackdrop(layout: RoomLayout): BackdropShape[] {
  const WB = layout.wallBottom;
  const vy = WB - HORIZON;
  const out: BackdropShape[] = [];
  const poly = (list: [number, number][], fill: string) =>
    out.push({ kind: 'polygon', points: pts(list), fill });
  const rect = (x: number, y: number, width: number, height: number, fill: string) =>
    out.push({ kind: 'rect', x, y, width, height, fill });
  const line = (x1: number, y1: number, x2: number, y2: number, stroke: string, width = 2) =>
    out.push({ kind: 'line', x1: n1(x1), y1: n1(y1), x2: n1(x2), y2: n1(y2), stroke, width });
  // Point d'une fuyante : celle qui passe par (x0, y0), prise à l'ordonnée y.
  const toward = (x0: number, y0: number, y: number) =>
    VANISH_X + ((x0 - VANISH_X) * (y - vy)) / (y0 - vy);
  // Hauteur, à l'abscisse x du mur gauche, de la fuyante qui part du coin du fond à la hauteur y0.
  const onLeftWall = (y0: number, x: number) =>
    vy + ((y0 - vy) * (VANISH_X - x)) / (VANISH_X - BACK.left);

  floor(layout, vy, { poly, line, out });
  // Plafond et poutres
  poly(
    [
      [0, 0],
      [SCENE_WIDTH, 0],
      [BACK.right, BACK.top],
      [BACK.left, BACK.top],
    ],
    '#b89f74',
  );
  for (let x = BACK.left + 60; x < BACK.right; x += 130)
    line(x, BACK.top, toward(x, BACK.top, 0), 0, '#8f7650', 6);
  backWall(layout, rect);
  for (const mirrored of [false, true]) {
    const X = (x: number) => (mirrored ? SCENE_WIDTH - x : x);
    const side = (list: [number, number][], fill: string) =>
      poly(
        list.map(([x, y]) => [X(x), y]),
        fill,
      );
    const band = (top: number, bottom: number, fill: string) =>
      side(
        [
          [0, onLeftWall(top, 0)],
          [BACK.left, top],
          [BACK.left, bottom],
          [0, onLeftWall(bottom, 0)],
        ],
        fill,
      );
    band(BACK.top, WB, '#d6c299');
    band(BACK.top, BACK.top + 28, '#5f2421');
    band(BACK.top + 22, BACK.top + 31, '#a8853a');
    band(WB - BACK.wainscot, WB, '#58321c');
    band(WB - BACK.wainscot, WB - BACK.wainscot + 6, '#a8853a');
    band(WB - 6, WB, '#2e180c');
    // applique
    const lamp = BACK.top + 70;
    side(
      [
        [44, onLeftWall(lamp + 30, 44)],
        [62, onLeftWall(lamp + 30, 62)],
        [62, onLeftWall(lamp + 80, 62)],
        [44, onLeftWall(lamp + 80, 44)],
      ],
      '#c9a24a',
    );
    side(
      [
        [40, onLeftWall(lamp, 40)],
        [66, onLeftWall(lamp, 66)],
        [62, onLeftWall(lamp + 30, 62)],
        [44, onLeftWall(lamp + 30, 44)],
      ],
      '#fff1c4',
    );
    line(X(BACK.left), BACK.top, X(BACK.left), WB, '#3a2516');
  }
  // Lustres et faisceaux de lumière jusqu'à l'estrade
  for (const x of [300, 660]) {
    rect(x - 2, 0, 4, BACK.top + 34, '#5a4320');
    rect(x - 18, BACK.top + 34, 36, 10, '#c9a24a');
    rect(x - 10, BACK.top + 44, 20, 6, '#fff1c4');
    poly(
      [
        [x - 14, BACK.top + 50],
        [x + 14, BACK.top + 50],
        [x + 150, layout.dais.cy],
        [x - 150, layout.dais.cy],
      ],
      'grad:beam',
    );
  }
  out.push({ kind: 'ellipse', cx: 480, cy: layout.dais.cy, rx: 420, ry: 150, fill: 'grad:pool' });
  return out.filter((shape) => shape.kind !== 'rect' || shape.height > 0);
}

/** Parquet : lames alternées qui fuient vers le point de fuite, joints décalés, ombre. */
function floor(
  layout: RoomLayout,
  vy: number,
  draw: {
    poly: (list: [number, number][], fill: string) => void;
    line: (x1: number, y1: number, x2: number, y2: number, stroke: string, width?: number) => void;
    out: BackdropShape[];
  },
) {
  const { height: H, wallBottom: WB } = layout;
  const far = (x0: number, y: number) => VANISH_X + ((x0 - VANISH_X) * (y - vy)) / (WB - vy);
  draw.out.push({ kind: 'rect', x: 0, y: WB, width: SCENE_WIDTH, height: H - WB, fill: '#8a5a36' });
  for (let x = BACK.left, i = 0; x < BACK.right; x += PLANK, i++)
    draw.poly(
      [
        [x, WB],
        [x + PLANK, WB],
        [far(x + PLANK, H), H],
        [far(x, H), H],
      ],
      i % 2 ? '#93613b' : '#83542f',
    );
  for (let x = BACK.left; x <= BACK.right; x += PLANK) draw.line(x, WB, far(x, H), H, '#5f3a20');
  for (let k = 1, y = vy + HORIZON * 1.3; y < H; k++, y = vy + HORIZON * 1.3 ** k)
    for (let x = BACK.left + ((k - 1) % 2) * PLANK; x < BACK.right; x += 2 * PLANK)
      draw.line(far(x, y), y, far(x + PLANK, y), y, '#5f3a20');
  draw.out.push({
    kind: 'rect',
    x: 0,
    y: WB,
    width: SCENE_WIDTH,
    height: H - WB,
    fill: 'grad:floor',
  });
}

/** Mur du fond : rayures, corniche, lambris, pilastres et tableaux (s'il y a la place). */
function backWall(
  layout: RoomLayout,
  rect: (x: number, y: number, width: number, height: number, fill: string) => void,
) {
  const WB = layout.wallBottom;
  const width = BACK.right - BACK.left;
  const panelTop = WB - BACK.wainscot;
  rect(BACK.left, BACK.top, width, WB - BACK.top, '#ead9b4');
  for (let x = BACK.left + 16; x < BACK.right; x += 32)
    rect(x, BACK.top + 30, 16, Math.max(0, panelTop - BACK.top - 30), '#e4d2ab');
  rect(BACK.left, BACK.top, width, 22, '#7a2e2a');
  rect(BACK.left, BACK.top + 22, width, 6, '#c9a24a');
  rect(BACK.left, BACK.top + 28, width, 3, '#8f6b22');
  rect(BACK.left, panelTop, width, BACK.wainscot, '#6b3d22');
  rect(BACK.left, panelTop, width, 6, '#c9a24a');
  rect(BACK.left, WB - 6, width, 6, '#3a1f10');
  for (let x = BACK.left + 18; x + 130 <= BACK.right - 10; x += 154) {
    rect(x, panelTop + 16, 130, 40, '#5a321b');
    rect(x, panelTop + 16, 130, 3, '#7d4a2b');
  }
  // Tableaux de part et d'autre du panneau, quand le mur est assez haut
  const frameTop = BACK.top + 56;
  const frameHeight = Math.min(150, panelTop - frameTop - 24);
  if (frameHeight < 70) return;
  const colors = [
    ['#4f7360', '#3d5b4b', '#e2c063'],
    ['#6e5a8a', '#58466f', '#c3add6'],
  ] as const;
  [112, 752].forEach((x, i) => {
    const [c1, c2, c3] = colors[i]!;
    rect(x + 44, BACK.top + 31, 8, frameTop - BACK.top - 31, '#8f6b22');
    rect(x - 2, frameTop - 2, 100, frameHeight + 4, '#3a2516');
    rect(x, frameTop, 96, frameHeight, '#a8802a');
    rect(x + 8, frameTop + 8, 80, frameHeight - 16, c1);
    rect(x + 8, frameTop + frameHeight * 0.6, 80, frameHeight * 0.4 - 8, c2);
    rect(x + 34, frameTop + frameHeight * 0.25, 28, frameHeight * 0.28, c3);
  });
}
