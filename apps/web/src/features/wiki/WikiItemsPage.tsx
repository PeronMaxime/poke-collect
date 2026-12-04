/**
 * Wiki des objets : tous les objets qu'un joueur peut obtenir, rangés par rubrique du Sac, avec
 * filtres ; la fiche d'un objet est dans `WikiItemSheet`.
 */
import type { ItemCategory } from '@poke/content';
import type { GameContext } from '@poke/game-core';
import { RARITY_LABELS, RARITY_STYLES, effectText, formatMoney, itemIcon } from '../../lib/labels';
import { WikiBreadcrumb } from './WikiBreadcrumb';
import { WikiItemSheet } from './WikiItemSheet';
import { searchKey, wikiItemLink } from './wiki';
import { SOURCE_GROUPS, itemCategoryTitles, useWikiItems } from './wikiItems';
import type { SourceGroup, WikiItem } from './wikiItems';

/** Filtres de la liste : texte, rubrique, façon de l'obtenir, objets à tenir seulement. */
export interface ItemFilters {
  search: string;
  category: ItemCategory | 'all';
  source: SourceGroup | 'all';
  heldOnly: boolean;
}

export const DEFAULT_ITEM_FILTERS: ItemFilters = {
  search: '',
  category: 'all',
  source: 'all',
  heldOnly: false,
};

/**
 * Liste des objets, ou fiche d'un objet (`selected` : son identifiant). Les filtres sont tenus par
 * le wiki, pour les retrouver en revenant d'une fiche.
 */
export function WikiItemsPage({
  ctx,
  selected,
  filters,
  onFiltersChange,
}: {
  ctx: GameContext;
  selected: string | null;
  filters: ItemFilters;
  onFiltersChange: (f: ItemFilters) => void;
}) {
  const all = useWikiItems(ctx);
  if (selected) {
    const item = all.find((w) => w.item.id === selected);
    return <WikiItemSheet ctx={ctx} item={item} itemId={selected} />;
  }
  return <ItemList ctx={ctx} all={all} filters={filters} onFiltersChange={onFiltersChange} />;
}

const matches = (w: WikiItem, f: ItemFilters, query: string) =>
  (!query || searchKey(w.item.name).includes(query)) &&
  (f.category === 'all' || w.item.category === f.category) &&
  (f.source === 'all' || w.groups.some((g) => g.group === f.source)) &&
  (!f.heldOnly || w.holder !== null);

function ItemList({
  ctx,
  all,
  filters,
  onFiltersChange,
}: {
  ctx: GameContext;
  all: WikiItem[];
  filters: ItemFilters;
  onFiltersChange: (f: ItemFilters) => void;
}) {
  const categories = itemCategoryTitles(ctx).filter((c) =>
    all.some((w) => w.item.category === c.id),
  );
  const query = searchKey(filters.search.trim());
  const list = all.filter((w) => matches(w, filters, query));
  const sections = categories
    .map((c) => ({ ...c, items: list.filter((w) => w.item.category === c.id) }))
    .filter((s) => s.items.length > 0);

  return (
    <div className="space-y-4">
      <WikiBreadcrumb items={[{ label: 'Objets' }]} />
      <div className="card space-y-2 p-4">
        <p className="text-sm text-slate-500">
          Tous les objets que l’on peut obtenir, rangés comme dans le Sac : à quoi ils servent, leur
          prix en boutique et à la revente, qui peut les tenir et où les trouver.
        </p>
        <ItemListFilters
          filters={filters}
          onChange={onFiltersChange}
          categories={categories}
          count={list.length}
        />
      </div>
      {sections.length === 0 ? (
        <p className="text-slate-500">Aucun objet ne correspond à ces critères.</p>
      ) : (
        sections.map((s) => (
          <section key={s.id} className="card p-4">
            <h3 className="mb-3 font-semibold">
              {s.title} <span className="text-sm font-normal text-slate-400">{s.items.length}</span>
            </h3>
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
              {s.items.map((w) => (
                <ItemRow key={w.item.id} ctx={ctx} item={w} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}

function ItemListFilters({
  filters,
  onChange,
  categories,
  count,
}: {
  filters: ItemFilters;
  onChange: (f: ItemFilters) => void;
  categories: { id: ItemCategory; title: string }[];
  count: number;
}) {
  const set = (patch: Partial<ItemFilters>) => onChange({ ...filters, ...patch });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        className="input max-w-64"
        placeholder="Rechercher un objet…"
        value={filters.search}
        onChange={(e) => set({ search: e.target.value })}
      />
      <select
        className="input w-auto"
        value={filters.category}
        onChange={(e) => set({ category: e.target.value as ItemFilters['category'] })}
      >
        <option value="all">Toutes les rubriques</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
      <select
        className="input w-auto"
        value={filters.source}
        onChange={(e) => set({ source: e.target.value as ItemFilters['source'] })}
      >
        <option value="all">Toutes les obtentions</option>
        {(Object.keys(SOURCE_GROUPS) as SourceGroup[]).map((g) => (
          <option key={g} value={g}>
            {SOURCE_GROUPS[g]}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-1.5 text-sm">
        <input
          type="checkbox"
          checked={filters.heldOnly}
          onChange={(e) => set({ heldOnly: e.target.checked })}
        />
        Peut être tenu
      </label>
      <span className="ml-auto text-sm text-slate-500">{count} objets</span>
    </div>
  );
}

/** Pastille d'information d'une ligne (prix, objet tenu). */
function Chip({ children, tone = 'plain' }: { children: string; tone?: 'plain' | 'held' }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-[11px] ${
        tone === 'held'
          ? 'bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300'
          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
      }`}
    >
      {children}
    </span>
  );
}

function ItemRow({ ctx, item: w }: { ctx: GameContext; item: WikiItem }) {
  const { item } = w;
  const effects = item.effects.map(effectText);
  return (
    <a
      href={wikiItemLink(item.id)}
      className="flex gap-3 rounded-lg border border-slate-200 p-2 hover:border-brand-500/60 dark:border-slate-800"
    >
      <img
        src={itemIcon(ctx, item.id)}
        alt=""
        className="h-10 w-10 shrink-0 [image-rendering:pixelated]"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">{item.name}</span>
          <span className={`text-xs ${RARITY_STYLES[item.rarity]}`}>
            {RARITY_LABELS[item.rarity]}
          </span>
        </div>
        <p className="text-xs text-slate-500">
          {effects.length > 0 ? effects.join(' · ') : item.description}
        </p>
        <div className="flex flex-wrap gap-1">
          {w.buyPrice !== null && <Chip>{`Achat ${formatMoney(Math.ceil(w.buyPrice))}`}</Chip>}
          <Chip>
            {item.sellPrice !== null ? `Vente ${formatMoney(item.sellPrice)}` : 'Invendable'}
          </Chip>
          {w.holder && (
            <Chip tone="held">
              {w.holder.kind === 'daycare' ? 'Tenu en pension' : 'Peut être tenu'}
            </Chip>
          )}
        </div>
        <p className="text-[11px] text-slate-400">
          {w.groups
            .map(({ group, count }) =>
              count > 1 ? `${SOURCE_GROUPS[group]} (${count})` : SOURCE_GROUPS[group],
            )
            .join(' · ')}
        </p>
      </div>
    </a>
  );
}
