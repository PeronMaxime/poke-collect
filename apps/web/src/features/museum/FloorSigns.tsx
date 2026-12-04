/**
 * Panneaux plantés au premier plan de la salle (`roomSigns.ts`) : la pancarte du plan du Musée à
 * gauche, les flèches vers l'alcôve précédente et suivante à droite, côte à côte (seulement celles
 * qui mènent quelque part : rien au bout, pas de retour au début).
 * `FloorSignsArt` les dessine dans le SVG de la salle ; `FloorSignsControls` pose par-dessus les
 * boutons, aux mêmes places, et ouvre le plan.
 */
import { useState } from 'react';
import { SCENE_WIDTH } from './roomGeometry';
import type { RoomLayout } from './roomGeometry';
import { alcoveArrow, planSign } from './roomSigns';
import type { Box, Signpost } from './roomSigns';
import { MuseumPlan } from './MuseumSign';
import type { SignModel } from './MuseumSign';

/** Teintes du bois des panneaux. */
const WOOD = {
  front: '#8a5a34',
  top: '#b07a4c',
  side: '#5e3a1f',
  post: '#6b4226',
  grain: '#6b4226',
  outline: '#3a2516',
  text: '#f6e7c1',
  nail: '#c9a24a',
} as const;

/** Sens des flèches à planter : vers l'alcôve précédente (-1) et suivante (+1), s'il y en a une. */
const arrowDirections = (sign: SignModel) =>
  [-1, 1].filter((delta) => {
    const target = sign.alcoveIndex + delta;
    return target >= 0 && target < sign.alcoves.length;
  });

/** Panneau survolé ou pris au clavier (contour blanc), et plan du Musée ouvert ou non. */
export function useFloorSigns() {
  const [hovered, setHovered] = useState<string | null>(null);
  const [planOpen, setPlanOpen] = useState(false);
  return { hovered, setHovered, planOpen, setPlanOpen };
}

/** État partagé entre le dessin des panneaux et leurs boutons (`useFloorSigns`). */
type FloorSignsState = ReturnType<typeof useFloorSigns>;

/** Clé d'un panneau : la pancarte du plan, ou la flèche d'un sens. */
const PLAN = 'plan';
const arrowKey = (delta: number) => `arrow${delta}`;

/** Dessin des panneaux, à placer dans le SVG après les piédestaux (ils sont devant). */
export function FloorSignsArt({
  layout,
  sign,
  state,
}: {
  layout: RoomLayout;
  sign: SignModel;
  state: FloorSignsState;
}) {
  const plan = planSign(layout);
  const { label } = plan;
  const board = plan.panels[0]!;
  return (
    <g>
      <SignpostArt signpost={plan} outlined={state.hovered === PLAN || state.planOpen} />
      {/* Carte pliée, puis « PLAN ». */}
      <g
        transform={`translate(${board.x + 14} ${label.y - 13})`}
        fill="none"
        stroke={WOOD.text}
        strokeWidth="2.5"
      >
        <path d="M0 5l9-4 9 4 9-4v21l-9 4-9-4-9 4z" />
        <path d="M9 1v21M18 5v21" />
      </g>
      <text
        x={label.x}
        // Les capitales de la police pixel vont de 2 à 20 au-dessus de la ligne de base : la placer
        // 11 sous le milieu de la planche centre les lettres.
        y={label.y + 11}
        textAnchor="middle"
        className="font-pixel"
        fontSize="20"
        fill={WOOD.text}
      >
        PLAN
      </text>
      {arrowDirections(sign).map((delta) => (
        <SignpostArt
          key={delta}
          signpost={alcoveArrow(layout, delta)}
          plain
          outlined={state.hovered === arrowKey(delta)}
        />
      ))}
    </g>
  );
}

/**
 * Un panneau : ombre au sol, contour blanc s'il est survolé (`outlined`), poteau, puis planches
 * (épaisseur, face avant, et sauf `plain` veinure et clous).
 */
function SignpostArt({
  signpost,
  plain = false,
  outlined = false,
}: {
  signpost: Signpost;
  plain?: boolean;
  outlined?: boolean;
}) {
  const { shadow, post, boards } = signpost;
  // Toutes les faces, redessinées en blanc et en trait épais derrière le panneau : son contour.
  const silhouette = [post, ...boards].flatMap((b) => [b.front, ...b.faces.map((f) => f.points)]);
  return (
    <g stroke={WOOD.outline} strokeWidth="2" strokeLinejoin="round">
      <ellipse {...shadow} fill="#1e1108" fillOpacity="0.35" stroke="none" />
      {outlined && (
        <g fill="#fff" stroke="#fff" strokeWidth="7">
          {silhouette.map((points) => (
            <polygon key={points} points={points} />
          ))}
        </g>
      )}
      {post.faces.map((face) => (
        <polygon key={face.points} points={face.points} fill={face.lit ? WOOD.top : WOOD.side} />
      ))}
      <polygon points={post.front} fill={WOOD.post} />
      {boards.map((board, i) => {
        const panel = signpost.panels[i]!;
        return (
          <g key={board.front}>
            {board.faces.map((face) => (
              <polygon
                key={face.points}
                points={face.points}
                fill={face.lit ? WOOD.top : WOOD.side}
              />
            ))}
            <polygon points={board.front} fill={WOOD.front} />
            {!plain && <Grain panel={panel} />}
          </g>
        );
      })}
    </g>
  );
}

/** Veinure et deux clous de laiton sur la face avant d'une planche. */
function Grain({ panel }: { panel: Box }) {
  return (
    <g stroke="none">
      <rect
        x={panel.x + 10}
        y={panel.y + panel.height - 7}
        width={panel.width * 0.3}
        height="2"
        fill={WOOD.grain}
      />
      <circle cx={panel.x + 7} cy={panel.y + 7} r="2.5" fill={WOOD.nail} />
      <circle cx={panel.x + panel.width - 7} cy={panel.y + 7} r="2.5" fill={WOOD.nail} />
    </g>
  );
}

const pct = (value: number, of: number) => `${(value / of) * 100}%`;

/** Position CSS d'une zone de la scène, en pourcentages de la salle. */
const place = (box: Box, layout: RoomLayout) => ({
  left: pct(box.x, SCENE_WIDTH),
  top: pct(box.y, layout.height),
  width: pct(box.width, SCENE_WIDTH),
  height: pct(box.height, layout.height),
});

/** Bouton invisible posé sur un panneau : le survol et le clavier se voient au contour blanc dessiné. */
const HIT_BUTTON = 'absolute inset-0 size-full cursor-pointer outline-none';

/** Boutons posés sur les panneaux dessinés ; la pancarte ouvre le plan du Musée au-dessus d'elle. */
export function FloorSignsControls({
  layout,
  sign,
  state,
}: {
  layout: RoomLayout;
  sign: SignModel;
  state: FloorSignsState;
}) {
  const { planOpen, setPlanOpen } = state;
  // Survol à la souris ou passage au clavier : le panneau `key` se détoure.
  const highlight = (key: string) => ({
    onPointerMove: () => state.setHovered(key),
    onPointerLeave: () => state.setHovered(null),
    onFocus: () => state.setHovered(key),
    onBlur: () => state.setHovered(null),
  });
  const plan = planSign(layout).hits[0]!;
  return (
    <>
      <div className="absolute" style={place(plan, layout)}>
        <button
          type="button"
          className={HIT_BUTTON}
          {...highlight(PLAN)}
          aria-expanded={planOpen}
          aria-haspopup="true"
          aria-label="Plan du Musée"
          title="Plan du Musée : choisir une salle"
          onClick={() => setPlanOpen((open) => !open)}
        />
        {planOpen && <MuseumPlan sign={sign} onClose={() => setPlanOpen(false)} />}
      </div>
      {arrowDirections(sign).map((delta) => {
        const target = sign.alcoveIndex + delta;
        const label = `${delta < 0 ? 'Alcôve précédente' : 'Alcôve suivante'} (alcôve ${target + 1})`;
        return (
          <div
            key={delta}
            className="absolute"
            style={place(alcoveArrow(layout, delta).hits[0]!, layout)}
          >
            <button
              type="button"
              className={HIT_BUTTON}
              {...highlight(arrowKey(delta))}
              aria-label={label}
              title={label}
              onClick={() => sign.openAlcove(target)}
            />
          </div>
        );
      })}
    </>
  );
}
