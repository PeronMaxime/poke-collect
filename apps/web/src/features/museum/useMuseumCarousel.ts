/**
 * Rotation du cercle de piédestaux : crans avec les flèches, piédestal amené devant d'un clic,
 * glisser sur la salle (calé sur le piédestal le plus proche au lâcher). Animée, sauf si le
 * joueur réduit les animations. Une salle par montage : le composant qui l'utilise a la salle pour
 * `key`, le cercle repart ainsi du premier objet à chaque salle.
 */
import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { useReducedMotion } from 'motion/react';
import { SCENE_WIDTH, angleAfterTurn, angleToFront, frontIndex, snapAngle } from './roomGeometry';

/** Durée d'un tour animé, en millisecondes. */
const SPIN_MS = 350;
/** Rotation par pixel glissé, sur une scène à sa taille d'origine (960 px). */
const RADIANS_PER_PX = 0.008;
/** Déplacement au-delà duquel un appui devient un glisser (le clic ne compte plus). */
const DRAG_THRESHOLD = 5;

/** État du cercle d'une salle de `count` objets, le premier devant au départ. */
export function useMuseumCarousel(count: number) {
  const reduceMotion = useReducedMotion();
  const [angle, setAngle] = useState(0);
  const angleRef = useRef(0);
  const frame = useRef(0);
  const drag = useRef<{ x: number; angle: number; moved: boolean } | null>(null);
  const justDragged = useRef(false);

  const set = (value: number) => {
    angleRef.current = value;
    setAngle(value);
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function spinTo(target: number) {
    cancelAnimationFrame(frame.current);
    if (reduceMotion) return set(target);
    const from = angleRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / SPIN_MS);
      set(from + (target - from) * (1 - (1 - t) ** 3));
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    drag.current = { x: e.clientX, angle: angleRef.current, moved: false };
  };
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!d.moved) cancelAnimationFrame(frame.current);
    d.moved = true;
    const perPx = (RADIANS_PER_PX * SCENE_WIDTH) / Math.max(e.currentTarget.clientWidth, 1);
    set(d.angle + dx * perPx);
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    justDragged.current = true;
    setTimeout(() => (justDragged.current = false), 0);
    spinTo(snapAngle(count, angleRef.current));
  };

  return {
    angle,
    front: frontIndex(count, angle),
    /** Un cran : +1 vers la gauche, -1 vers la droite. */
    turn: (direction: number) => spinTo(angleAfterTurn(count, angleRef.current, direction)),
    bringToFront: (index: number) => {
      if (!justDragged.current) spinTo(angleToFront(count, index, angleRef.current));
    },
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerLeave: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}
