/**
 * Décors en pixel art des zones de la barre des souterrains, de la surface vers les profondeurs :
 * une galerie de mine étayée, une caverne à cristaux, le cœur de lave. SVG en ligne (`data:`, permis
 * par la CSP comme les décors des expéditions) de 128 × 32, posés en `cover` dans chaque zone.
 */

const W = 128;
const H = 32;

const r = (x: number, y: number, w: number, h: number, fill: string) =>
  `<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${fill}'/>`;

/** Dessine chaque élément d'une liste de coordonnées. */
const each = (
  points: readonly (readonly [number, number])[],
  draw: (x: number, y: number) => string,
) => points.map(([x, y]) => draw(x, y)).join('');

/** Stalactite (pointe en bas, depuis `y`) ou stalagmite (pointe en haut, posée sur `y`). */
const spike = (x: number, y: number, fill: string, down: boolean) =>
  (
    [
      [0, 6, 2, 0],
      [1, 4, 2, 2],
      [2, 2, 3, 4],
    ] as const
  )
    .map(([dx, w, h, offset]) => r(x + dx, down ? y + offset : y - offset - h, w, h, fill))
    .join('');

/** Galeries : boisage de mine, lanternes, rails sur la terre battue. */
const tunnel =
  r(0, 0, W, H, '#b07a44') +
  r(0, 6, W, 20, '#7a4c2a') +
  r(0, 26, W, 6, '#a06c3c') +
  each(
    [
      [6, 10],
      [27, 18],
      [49, 12],
      [83, 20],
      [97, 9],
      [118, 16],
    ],
    (x, y) => r(x, y, 2, 1, '#94603a') + r(x + 3, y + 4, 1, 1, '#d8a670'),
  ) +
  r(0, 3, W, 3, '#5e3a1e') +
  r(0, 3, W, 1, '#8a5a30') +
  [8, 40, 72, 104].map((x) => r(x, 6, 4, 20, '#6a4220') + r(x, 6, 1, 20, '#8e5a30')).join('') +
  [22, 86]
    .map(
      (x) =>
        r(x, 6, 1, 3, '#3a3a44') + r(x - 2, 9, 5, 6, '#f0a840') + r(x - 1, 10, 3, 4, '#f8e070'),
    )
    .join('') +
  Array.from({ length: 16 }, (_, i) => r(i * 8 + 2, 27, 3, 4, '#5e3a1e')).join('') +
  r(0, 28, W, 1, '#8c8c98') +
  r(0, 30, W, 1, '#8c8c98');

/** Profondeurs : roche sombre, stalactites, stalagmites, cristaux bleus et une flaque. */
const caverns =
  r(0, 0, W, H, '#3e3446') +
  r(0, 0, W, 4, '#2a2232') +
  r(0, 28, W, 4, '#2a2232') +
  each(
    [
      [14, 14],
      [44, 9],
      [70, 17],
      [100, 12],
    ],
    (x, y) => r(x, y, 3, 1, '#4e4458') + r(x + 1, y + 1, 1, 1, '#4e4458'),
  ) +
  [4, 30, 58, 90, 116].map((x) => spike(x, 4, '#54485e', true)).join('') +
  r(77, 12, 1, 2, '#78a8d8') +
  r(36, 16, 1, 2, '#78a8d8') +
  [20, 104].map((x) => spike(x, 28, '#54485e', false)).join('') +
  each(
    [
      [6, 28],
      [72, 28],
    ],
    (x, y) =>
      r(x, y - 6, 2, 6, '#58c8f0') +
      r(x + 2, y - 9, 2, 9, '#88d8f8') +
      r(x + 2, y - 9, 1, 3, '#d8f8ff') +
      r(x + 4, y - 5, 2, 5, '#58c8f0'),
  ) +
  r(40, 27, 26, 1, '#3a6a9a') +
  r(44, 27, 6, 1, '#6a9ac8');

/** Cœur de la Terre : roche brûlante, veines de magma, braises, rivière de lave. */
const core =
  r(0, 0, W, H, '#2e1614') +
  r(0, 0, W, 4, '#1e0e0c') +
  [10, 46, 84, 112]
    .map((x) => spike(x, 4, '#4a2420', true) + r(x + 2, 11, 2, 1, '#f87830'))
    .join('') +
  each(
    [
      [2, 13],
      [32, 18],
      [62, 10],
      [96, 16],
    ],
    (x, y) =>
      r(x, y, 4, 1, '#d8481a') +
      r(x + 4, y + 1, 3, 1, '#d8481a') +
      r(x + 7, y + 2, 4, 1, '#f07a2a') +
      r(x + 11, y + 1, 3, 1, '#d8481a'),
  ) +
  each(
    [
      [24, 7],
      [54, 20],
      [76, 6],
      [122, 21],
    ],
    (x, y) => r(x, y, 1, 1, '#f8b040'),
  ) +
  r(68, 20, 3, 3, '#f04050') +
  r(69, 20, 1, 1, '#ffb0b8') +
  r(0, 24, W, 8, '#e05418') +
  r(0, 24, W, 1, '#f8b838') +
  each(
    [
      [8, 27],
      [38, 29],
      [60, 26],
      [92, 28],
      [114, 26],
    ],
    (x, y) => r(x, y, 3, 1, '#f8e070') + r(x + 1, y - 1, 1, 1, '#f8e070'),
  );

const toUrl = (body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='xMidYMid slice' shape-rendering='crispEdges'>${body}</svg>`,
  )}")`;

/** Décors dans l'ordre des profondeurs ; le dernier sert aussi aux zones au-delà. */
const SCENES = [tunnel, caverns, core].map(toUrl);

/** Image de fond (`background-image`) de la zone à la profondeur donnée (0 = la plus haute). */
export function zoneScene(depth: number): string {
  return SCENES[Math.min(depth, SCENES.length - 1)]!;
}
