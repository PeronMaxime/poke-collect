/**
 * Colonne des bâtiments (grand écran) : une fenêtre réduite par bâtiment débloqué, déplaçable
 * et repliable ; ordre et fenêtres masquées gardés dans le navigateur.
 */
import { useState } from 'react';
import type { ReactNode } from 'react';
import { motion, Reorder, useDragControls } from 'motion/react';
import type { GameContext } from '@poke/game-core';
import {
  reorderWidgets,
  toggleWidgetCollapsed,
  useWidgetSettings,
  widgetTab,
} from '../../lib/widgets';
import type { BuildingTab, WidgetId } from '../../lib/widgets';
import { CenterTile } from './CenterTile';
import { DaycareTile } from './DaycareTile';
import { FarmTile } from './FarmTile';
import { UndergroundTile } from './UndergroundTile';
import { IncubatorTile } from './IncubatorTile';
import { LaboratoryTile } from './LaboratoryTile';
import { WidgetHandleContext } from './tileParts';

/**
 * Colonne de droite (grand écran) : les bâtiments débloqués en version réduite. Chaque fenêtre
 * montre un Centre, une pension, une place du Laboratoire ou un champ à la fois (petits carrés pour
 * passer aux suivants) et les actions rapides ; un clic ailleurs que sur un bouton ouvre la page
 * du bâtiment. La poignée de l'en-tête déplace la fenêtre ; ordre et fenêtres masquées (menu
 * « Widgets ») sont gardés dans le navigateur.
 *
 * La colonne reste fixe pendant que le centre de la page défile ; plus haute que la fenêtre, elle
 * défile seule sous la souris (sans barre visible), jusqu'au bas du dernier widget.
 */
export function BuildingsColumn({
  ctx,
  buildings,
}: {
  ctx: GameContext;
  buildings: readonly BuildingTab[];
}) {
  const { order, hidden, collapsed } = useWidgetSettings();
  const shown = order.filter((id) => !hidden.has(id) && buildings.includes(widgetTab(id)));
  if (shown.length === 0) return null;

  const reorder = (next: WidgetId[]) => reorderWidgets(next);
  const move = (id: WidgetId, delta: -1 | 1) => {
    const from = shown.indexOf(id);
    const to = from + delta;
    if (to < 0 || to >= shown.length) return;
    const next = [...shown];
    next.splice(to, 0, ...next.splice(from, 1));
    reorder(next);
  };

  return (
    // Zone de défilement autour du groupe : le glisser-déposer fait défiler le premier ancêtre
    // défilant quand on approche d'un bord, et `layoutScroll` corrige ses mesures du défilement.
    // Marge de 4 px rendue par le remplissage : les ombres et contours des widgets ne sont pas
    // coupés par le bord de la zone, et la colonne garde sa place et son alignement.
    <motion.div
      layoutScroll
      className="no-scrollbar sticky top-[calc(var(--hud-h,0px)+1rem-4px)] -m-1 hidden max-h-[calc(100dvh-var(--hud-h,0px)-2rem+8px)] w-82 shrink-0 overflow-y-auto overscroll-contain xl:block"
    >
      <Reorder.Group
        as="aside"
        axis="y"
        values={shown}
        onReorder={reorder}
        aria-label="Bâtiments"
        className="flex flex-col gap-4 p-1"
      >
        {shown.map((id) => (
          <DraggableWidget
            key={id}
            id={id}
            onMove={(delta) => move(id, delta)}
            collapsed={collapsed.has(id)}
          >
            {id === 'center' && <CenterTile ctx={ctx} />}
            {id === 'daycare' && <DaycareTile ctx={ctx} />}
            {id === 'incubator' && <IncubatorTile ctx={ctx} />}
            {id === 'laboratory' && <LaboratoryTile ctx={ctx} />}
            {id === 'farm' && <FarmTile ctx={ctx} />}
            {id === 'underground' && <UndergroundTile ctx={ctx} />}
          </DraggableWidget>
        ))}
      </Reorder.Group>
    </motion.div>
  );
}

/** Fenêtre déplaçable : seule la poignée de son en-tête lance le glisser. */
function DraggableWidget({
  id,
  onMove,
  collapsed,
  children,
}: {
  id: WidgetId;
  onMove: (delta: -1 | 1) => void;
  collapsed: boolean;
  children: ReactNode;
}) {
  const controls = useDragControls();
  const [dragging, setDragging] = useState(false);
  return (
    <Reorder.Item
      as="div"
      value={id}
      dragListener={false}
      dragControls={controls}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      className={`relative ${dragging ? 'z-10 [&>section]:shadow-2xl [&>section]:ring-2 [&>section]:ring-brand-500/60' : ''}`}
    >
      <WidgetHandleContext.Provider
        value={{
          start: (e) => controls.start(e),
          move: onMove,
          collapsed,
          toggle: () => toggleWidgetCollapsed(id),
        }}
      >
        {children}
      </WidgetHandleContext.Provider>
    </Reorder.Item>
  );
}
