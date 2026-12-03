import { describe, expect, it } from 'vitest';
import {
  angleAfterTurn,
  angleToFront,
  frontIndex,
  pageAlcoves,
  SCENE_HEIGHTS,
  SCENE_WIDTH,
  pedestalShapes,
  ringSpots,
  roomLayout,
  snapAngle,
} from './roomGeometry';
import { roomBackdrop } from './roomBackdrop';
import { alcoveArrow, planSign } from './roomSigns';

const ids = (count: number) => Array.from({ length: count }, (_, i) => `objet-${i}`);

describe('alcôves du Musée', () => {
  it('découpe une grande page en cercles de 12 objets au plus', () => {
    expect(pageAlcoves(ids(5)).map((a) => a.length)).toEqual([5]);
    expect(pageAlcoves(ids(12)).map((a) => a.length)).toEqual([12]);
    const big = pageAlcoves(ids(63));
    expect(big.map((a) => a.length)).toEqual([11, 11, 11, 11, 11, 8]);
    expect(big.flat()).toEqual(ids(63));
    expect(pageAlcoves([])).toEqual([]);
  });
});

describe('cercle des piédestaux', () => {
  it('amène devant l’objet voulu par le plus court chemin', () => {
    expect(frontIndex(12, 0)).toBe(0);
    const step = (Math.PI * 2) / 12;
    expect(frontIndex(12, angleAfterTurn(12, 0, -1))).toBe(1);
    expect(frontIndex(12, angleAfterTurn(12, 0, 1))).toBe(11);
    const toLast = angleToFront(12, 11, 0);
    expect(toLast).toBeCloseTo(step); // un cran dans l'autre sens, pas onze
    expect(frontIndex(12, toLast)).toBe(11);
    expect(snapAngle(12, step * 0.6)).toBeCloseTo(step);
  });

  it('range les piédestaux du fond vers le devant, le plus grand devant', () => {
    const spots = ringSpots(roomLayout(700).ring, 6, 0);
    const front = spots.at(-1)!;
    expect(front.index).toBe(0);
    expect(front.scale).toBe(Math.max(...spots.map((s) => s.scale)));
    expect(spots[0]!.scale).toBeLessThan(front.scale);
    expect(front.side).toBeCloseTo(0);
  });

  it('montre la face du piédestal tournée vers le centre de la salle', () => {
    const left = pedestalShapes(1);
    const right = pedestalShapes(-1);
    const xs = (points: string) => points.split(' ').map((p) => Number(p.split(',')[0]));
    expect(Math.min(...xs(left.shaft.side))).toBeGreaterThan(0);
    expect(Math.max(...xs(right.shaft.side))).toBeLessThan(0);
  });
});

describe('hauteur de la salle', () => {
  it('remonte le sol quand la place manque, entre deux bornes', () => {
    const tall = roomLayout(10_000);
    const short = roomLayout(0);
    expect(tall.height).toBe(SCENE_HEIGHTS.max);
    expect(short.height).toBe(SCENE_HEIGHTS.min);
    const mid = roomLayout(650);
    expect(mid.height).toBe(650);
    expect(mid.wallBottom).toBeLessThan(tall.wallBottom);
    // l'estrade reste posée sur le parquet, devant le mur
    for (const layout of [tall, short, mid]) {
      expect(layout.dais.cy - layout.dais.ry).toBeGreaterThan(layout.wallBottom);
      expect(layout.dais.cy + layout.dais.ry).toBeLessThan(layout.height);
    }
  });

  it('dessine le décor sans valeur invalide, avec ou sans tableaux', () => {
    for (const height of [SCENE_HEIGHTS.min, SCENE_HEIGHTS.max]) {
      const shapes = roomBackdrop(roomLayout(height));
      expect(shapes.length).toBeGreaterThan(50);
      expect(JSON.stringify(shapes)).not.toMatch(/NaN|Infinity/);
    }
  });

  it('plante la pancarte et les flèches au premier plan, dans la salle, avec leur zone cliquable', () => {
    for (const height of [SCENE_HEIGHTS.min, SCENE_HEIGHTS.max]) {
      const layout = roomLayout(height);
      for (const signpost of [planSign(layout), alcoveArrow(layout, -1), alcoveArrow(layout, 1)]) {
        expect(JSON.stringify(signpost)).not.toMatch(/NaN|Infinity/);
        expect(signpost.hits).toHaveLength(signpost.boards.length);
        for (const hit of signpost.hits) {
          expect(hit.x).toBeGreaterThanOrEqual(0);
          expect(hit.x + hit.width).toBeLessThanOrEqual(SCENE_WIDTH);
          // devant l'estrade : sous le niveau des pieds des piédestaux de côté
          expect(hit.y).toBeGreaterThan(layout.ring.cy);
          expect(hit.y + hit.height).toBeLessThanOrEqual(layout.height);
        }
        // planches épaisses : au moins une face d'épaisseur visible, mais pas toutes
        for (const board of signpost.boards) {
          const corners = board.front.split(' ').length;
          expect(board.faces.length).toBeGreaterThan(0);
          expect(board.faces.length).toBeLessThan(corners);
        }
      }
      // les deux flèches côte à côte, sans se chevaucher
      const [left, right] = [alcoveArrow(layout, -1).hits[0]!, alcoveArrow(layout, 1).hits[0]!];
      expect(left.x + left.width).toBeLessThanOrEqual(right.x);
      expect(left.y).toBe(right.y);
    }
  });
});
