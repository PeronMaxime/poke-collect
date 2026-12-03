import { useMemo, useState } from 'react';
import {
  DEFAULT_MUSEUM_PAGE_PERCENT,
  DEFAULT_MUSEUM_SETTINGS,
  ITEM_CATEGORIES,
  normalizeBag,
  museumItemIdsByCategory,
  museumSettingsSchema,
} from '@poke/content';
import type { ItemCategory, MuseumPage, MuseumSettings } from '@poke/content';
import { WithWorkingVersion } from '../../components/EntityPage';
import { validate } from '../../components/forms/fields';
import { SettingsPage } from '../../components/SettingsPage';
import type { WorkingVersion } from '../../lib/content';
import { useSaveBalance } from '../../lib/content';

/**
 * Page « Musée » : les pages du Musée (une catégorie d'objets chacune), leur ordre, leur titre et
 * le bonus d'argent qu'elles donnent une fois remplies.
 */

/** Longueur maximale d'un titre de page (comme le menu). */
const MAX_TITLE = 30;

/** Page « Musée » de l'admin. */
export function MuseumSettingsPage() {
  return (
    <WithWorkingVersion>
      {(w) => <MuseumEditor key={w.version.id} working={w} />}
    </WithWorkingVersion>
  );
}

/** État de l'éditeur : pages réordonnées, titres et bonus, enregistrement. */
function useMuseumEditor({ working }: { working: WorkingVersion }) {
  const balance = working.content.balance;
  const initial = balance.museum.pages;
  const [pages, setPages] = useState<MuseumPage[]>(initial);
  const save = useSaveBalance(working.version.id);
  const editable = working.editable;
  const { sectionTitles } = normalizeBag(balance.bag);

  // Objets que chaque catégorie exposerait : obtenables, sans effet qui agit au sac.
  const counts = useMemo(
    () =>
      new Map(
        [...museumItemIdsByCategory(working.content)].map(([category, ids]) => [
          category,
          ids.length,
        ]),
      ),
    [working.content],
  );

  const dirty = JSON.stringify(pages) !== JSON.stringify(initial);
  const isDefault = JSON.stringify(pages) === JSON.stringify(DEFAULT_MUSEUM_SETTINGS.pages);
  const { valid } = validate(museumSettingsSchema, { pages });
  const unused = ITEM_CATEGORIES.filter((c) => !pages.some((p) => p.category === c));

  const update = (index: number, patch: Partial<MuseumPage>) =>
    setPages(pages.map((p, i) => (i === index ? { ...p, ...patch } : p)));
  function move(index: number, delta: number) {
    const next = [...pages];
    const [moved] = next.splice(index, 1);
    next.splice(index + delta, 0, moved!);
    setPages(next);
  }
  const add = (category: ItemCategory) =>
    setPages([...pages, { category, moneyPercent: DEFAULT_MUSEUM_PAGE_PERCENT }]);
  const remove = (index: number) => setPages(pages.filter((_, i) => i !== index));

  function submit() {
    const museum: MuseumSettings = {
      pages: pages.map(({ category, title, moneyPercent }) => {
        const trimmed = title?.trim();
        return trimmed && trimmed !== sectionTitles[category]
          ? { category, title: trimmed, moneyPercent }
          : { category, moneyPercent };
      }),
    };
    save.mutate({ ...balance, museum });
  }

  return {
    pages,
    counts,
    sectionTitles,
    unused,
    editable,
    save,
    dirty,
    valid,
    isDefault,
    update,
    move,
    add,
    remove,
    submit,
    cancel: () => setPages(initial),
    resetToDefault: () => setPages(DEFAULT_MUSEUM_SETTINGS.pages),
    working,
  };
}

/** Ce qu'affichent les pièces de `MuseumEditor`. */
type MuseumEditorModel = ReturnType<typeof useMuseumEditor>;

function MuseumEditor({ working }: { working: WorkingVersion }) {
  const m = useMuseumEditor({ working });
  return (
    <SettingsPage
      title="Musée"
      description="Pages du Musée, dans l’ordre où le joueur les parcourt avec les flèches. Chaque page expose les objets obtenables d’une catégorie (réglée sur chaque objet) : le joueur y dépose un exemplaire de chacun, qui quitte son sac pour toujours. Une page remplie donne pour toujours son bonus d’argent gagné en combat, même si des objets s’y ajoutent ensuite."
      working={working}
      save={m.save}
      dirty={m.dirty}
      valid={m.valid}
      onCancel={m.cancel}
      onSave={m.submit}
      extraActions={
        <button className="btn-ghost" disabled={m.isDefault} onClick={m.resetToDefault}>
          Musée par défaut
        </button>
      }
    >
      {!m.valid && (
        <p className="text-sm text-red-600">
          Les titres font {MAX_TITLE} caractères au plus, et les bonus vont de 0 à 100 %.
        </p>
      )}
      <MuseumPagesEditor m={m} />
    </SettingsPage>
  );
}

/** Liste des pages : titre, objets obtenables, bonus, ordre ; ajout d'une catégorie. */
function MuseumPagesEditor({ m }: { m: MuseumEditorModel }) {
  const { pages, counts, sectionTitles, unused, editable, update, move, add, remove } = m;
  return (
    <div className="space-y-3">
      <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {pages.map((page, i) => {
          const count = counts.get(page.category) ?? 0;
          return (
            <li key={page.category} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <input
                className="input h-8 min-w-40 flex-1 py-0"
                value={page.title ?? ''}
                maxLength={MAX_TITLE}
                placeholder={sectionTitles[page.category]}
                disabled={!editable}
                aria-label={`Titre de la page ${sectionTitles[page.category]}`}
                onChange={(e) => update(i, { title: e.target.value || undefined })}
              />
              <span className="w-28 font-mono text-xs text-slate-400">#{page.category}</span>
              <span className={`w-24 text-xs ${count === 0 ? 'text-amber-600' : 'text-slate-500'}`}>
                {count} objet(s)
              </span>
              <label className="flex items-center gap-1 text-xs">
                +
                <input
                  type="number"
                  className="input h-8 w-20 py-0"
                  min={0}
                  max={100}
                  step={0.5}
                  value={page.moneyPercent}
                  disabled={!editable}
                  aria-label={`Bonus d’argent de la page ${sectionTitles[page.category]}`}
                  onChange={(e) => update(i, { moneyPercent: Number(e.target.value) })}
                />
                % d’argent
              </label>
              {editable && (
                <>
                  <button
                    className="btn-ghost px-2"
                    disabled={i === 0}
                    title="Monter la page"
                    onClick={() => move(i, -1)}
                  >
                    ↑
                  </button>
                  <button
                    className="btn-ghost px-2"
                    disabled={i === pages.length - 1}
                    title="Descendre la page"
                    onClick={() => move(i, 1)}
                  >
                    ↓
                  </button>
                  <button
                    className="btn-ghost px-2"
                    title="Retirer la page"
                    onClick={() => remove(i)}
                  >
                    ✕
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
      {pages.length === 0 && (
        <p className="text-sm text-slate-500">Aucune page : le Musée est vide.</p>
      )}
      {editable && unused.length > 0 && (
        <select
          className="input w-auto"
          value=""
          aria-label="Ajouter une page"
          onChange={(e) => add(e.target.value as ItemCategory)}
        >
          <option value="">+ Ajouter une page…</option>
          {unused.map((c) => (
            <option key={c} value={c}>
              {sectionTitles[c]} ({counts.get(c) ?? 0} objet(s))
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
