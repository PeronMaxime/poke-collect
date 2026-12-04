/**
 * Fiche d'un objet dans le wiki : utilité, Pokémon concernés, prix, niveaux d'un objet tenu et
 * toutes les façons de l'obtenir.
 */
import type { ReactNode } from 'react';
import {
  heldBonusEffect,
  heldBonusPercent,
  heldCopiesForLevel,
  heldItemMaxLevel,
} from '@poke/game-core';
import type { GameContext, ItemSource } from '@poke/game-core';
import { PokemonSprite } from '../../components/ui';
import {
  RARITY_LABELS,
  RARITY_STYLES,
  effectText,
  formatMoney,
  heldBonusText,
  itemIcon,
  speciesName,
  typeLabel,
} from '../../lib/labels';
import { itemSourceText, shopPriceText, shortLootText } from './itemSourceText';
import { WikiBreadcrumb } from './WikiBreadcrumb';
import { wikiLink, wikiPokemonLink } from './wiki';
import { SOURCE_GROUPS, itemCategoryTitles, sourceGroup } from './wikiItems';
import type { ItemHolder, SourceGroup, WikiItem } from './wikiItems';

/** Fiche de l'objet, ou message s'il n'est obtenable nulle part (`item` absent). */
export function WikiItemSheet({
  ctx,
  item: w,
  itemId,
}: {
  ctx: GameContext;
  item: WikiItem | undefined;
  itemId: string;
}) {
  const name = w?.item.name ?? ctx.item(itemId)?.name ?? itemId;
  return (
    <div className="space-y-4">
      <WikiBreadcrumb items={[{ label: 'Objets', href: wikiLink('objets') }, { label: name }]} />
      {w ? (
        <ItemSheet ctx={ctx} item={w} />
      ) : (
        <p className="text-slate-500">Cet objet ne s’obtient nulle part pour l’instant.</p>
      )}
    </div>
  );
}

function Section({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-4 ${className}`}>
      <h3 className="mb-3 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function ItemSheet({ ctx, item: w }: { ctx: GameContext; item: WikiItem }) {
  const { item } = w;
  const category = itemCategoryTitles(ctx).find((c) => c.id === item.category)?.title;
  const held = heldBonusEffect(ctx, item.id);
  return (
    <>
      <div className="card flex flex-col items-center gap-4 p-5 sm:flex-row sm:items-start">
        <img
          src={itemIcon(ctx, item.id)}
          alt=""
          className="h-20 w-20 shrink-0 [image-rendering:pixelated]"
        />
        <div className="min-w-0 flex-1 space-y-1 text-center sm:text-left">
          <h2 className="text-2xl font-bold">{item.name}</h2>
          <p className="text-sm">
            <span className="text-slate-500">{category}</span> ·{' '}
            <span className={RARITY_STYLES[item.rarity]}>{RARITY_LABELS[item.rarity]}</span>
          </p>
          {item.description && <p className="text-sm text-slate-500">{item.description}</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Section title="Utilité">
          <ItemUses ctx={ctx} item={w} />
        </Section>
        <Section title="Prix">
          <ItemPrices item={w} />
        </Section>
        {held && (
          <Section title="Niveaux" className="md:col-span-2">
            <HeldLevels ctx={ctx} effect={held} />
          </Section>
        )}
        <Section title="Obtention" className="md:col-span-2">
          <ItemSourcesList ctx={ctx} item={w} />
        </Section>
      </div>
    </>
  );
}

/** Lien vers la fiche d'un Pokémon, avec son sprite. */
function PokemonLink({
  ctx,
  speciesId,
  formId,
}: {
  ctx: GameContext;
  speciesId: number;
  formId: number | null;
}) {
  return (
    <a
      href={wikiPokemonLink(speciesId, formId)}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 py-0.5 pr-2 text-xs hover:border-brand-500/60 dark:border-slate-800"
    >
      <PokemonSprite speciesId={speciesId} formId={formId} size={32} />
      {speciesName(ctx, speciesId, formId)}
    </a>
  );
}

function holderText(holder: ItemHolder): string {
  switch (holder.kind) {
    case 'form':
      return 'Tenu au PC par ce Pokémon seulement :';
    case 'type':
      return `Tenu au PC par un Pokémon de type ${typeLabel(holder.type)} seulement.`;
    case 'any':
      return 'Tenu au PC par n’importe quel Pokémon (un objet tenu par Pokémon).';
    case 'daycare':
      return 'Tenu par un parent déposé à la Pension.';
  }
}

function ItemUses({ ctx, item: w }: { ctx: GameContext; item: WikiItem }) {
  const { item, holder, evolutions } = w;
  const fossil = ctx.itemEffect(item.id, 'fossil');
  return (
    <div className="space-y-3 text-sm">
      {item.effects.length > 0 ? (
        <ul className="list-disc space-y-0.5 pl-5">
          {item.effects.map((e, i) => (
            <li key={i}>{effectText(e)}</li>
          ))}
        </ul>
      ) : (
        <p className="text-slate-500">
          {evolutions.length > 0 ? 'Sert aux évolutions ci-dessous.' : 'Aucun effet direct.'}
        </p>
      )}
      {holder && (
        <div className="space-y-1">
          <p>{holderText(holder)}</p>
          {holder.kind === 'form' && (
            <PokemonLink ctx={ctx} speciesId={holder.speciesId} formId={holder.formId} />
          )}
        </div>
      )}
      {fossil && (
        <div className="space-y-1">
          <p>Ranime au Laboratoire :</p>
          <PokemonLink ctx={ctx} speciesId={fossil.speciesId} formId={fossil.formId ?? null} />
        </div>
      )}
      {evolutions.length > 0 && (
        <div className="space-y-1">
          <p>Fait évoluer (consommé) :</p>
          <ul className="space-y-1">
            {evolutions.map((e) => (
              <li
                key={`${e.fromSpeciesId}:${e.fromFormId}:${e.toSpeciesId}:${e.toFormId}`}
                className="flex flex-wrap items-center gap-1"
              >
                <PokemonLink ctx={ctx} speciesId={e.fromSpeciesId} formId={e.fromFormId} />
                <span className="text-slate-400">→</span>
                <PokemonLink ctx={ctx} speciesId={e.toSpeciesId} formId={e.toFormId} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ItemPrices({ item: w }: { item: WikiItem }) {
  const shop = w.sources.filter((s) => s.kind === 'shop');
  return (
    <div className="space-y-2 text-sm">
      <div>
        <p className="font-medium">Achat en boutique</p>
        {shop.length > 0 ? (
          <ul className="space-y-0.5 text-slate-600 dark:text-slate-300">
            {shop.map(({ entry }) => (
              <li key={entry.id}>
                {shopPriceText(entry)}
                {entry.unlock.type !== 'always' && ' (à débloquer, voir Obtention)'}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-500">Pas en vente.</p>
        )}
      </div>
      <div>
        <p className="font-medium">Revente à la boutique</p>
        <p className="text-slate-600 dark:text-slate-300">
          {w.item.sellPrice !== null ? `${formatMoney(w.item.sellPrice)} l’unité` : 'Invendable.'}
        </p>
      </div>
    </div>
  );
}

function HeldLevels({
  ctx,
  effect,
}: {
  ctx: GameContext;
  effect: NonNullable<ReturnType<typeof heldBonusEffect>>;
}) {
  const levels = Array.from({ length: heldItemMaxLevel(ctx) }, (_, i) => i + 1);
  return (
    <div className="space-y-2 text-sm">
      <p className="text-slate-500">
        L’objet trouvé est au niveau 1 ; l’améliorer au PC consomme d’autres exemplaires au niveau 1
        pris dans le Sac.
      </p>
      <table className="w-full text-left">
        <thead className="text-xs text-slate-500">
          <tr>
            <th className="py-1 pr-3 font-medium">Niveau</th>
            <th className="py-1 pr-3 font-medium">Bonus</th>
            <th className="py-1 font-medium">Exemplaires en tout</th>
          </tr>
        </thead>
        <tbody>
          {levels.map((level) => (
            <tr key={level} className="border-t border-slate-100 dark:border-slate-800">
              <td className="py-1 pr-3">{level}</td>
              <td className="py-1 pr-3">
                {heldBonusText(effect, heldBonusPercent(ctx, effect, level))}
              </td>
              <td className="py-1">{heldCopiesForLevel(ctx, level)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type ZoneSource = Extract<ItemSource, { kind: 'zone' }>;

/** Butin d'expédition, une ligne par région : les zones et leur chance à chaque tirage. */
function zoneLines(ctx: GameContext, sources: readonly ZoneSource[]): string[] {
  const byRegion = new Map<string, string[]>();
  for (const { zone, loot } of sources) {
    const list = byRegion.get(zone.regionId) ?? [];
    list.push(`${zone.name} (${shortLootText(loot)})`);
    byRegion.set(zone.regionId, list);
  }
  return [...byRegion].map(
    ([regionId, zones]) => `${ctx.region(regionId)?.name ?? regionId} : ${zones.join(', ')}`,
  );
}

function ItemSourcesList({ ctx, item: w }: { ctx: GameContext; item: WikiItem }) {
  const byGroup = new Map<SourceGroup, string[]>();
  for (const s of w.sources) {
    if (s.kind === 'zone') continue;
    const group = sourceGroup(s);
    byGroup.set(group, [...(byGroup.get(group) ?? []), itemSourceText(ctx, s)]);
  }
  const zones = w.sources.filter((s): s is ZoneSource => s.kind === 'zone');
  if (zones.length > 0) byGroup.set('expedition', zoneLines(ctx, zones));
  const groups = (Object.keys(SOURCE_GROUPS) as SourceGroup[]).filter((g) => byGroup.has(g));
  return (
    <div className="space-y-3 text-sm">
      {groups.map((g) => (
        <div key={g}>
          <p className="mb-1 font-medium">{SOURCE_GROUPS[g]}</p>
          {g === 'expedition' && (
            <p className="mb-1 text-xs text-slate-500">
              Chance à chaque tirage de butin (et nombre trouvé s’il peut y en avoir plusieurs).
            </p>
          )}
          <ul className="list-disc space-y-0.5 pl-5 text-slate-600 dark:text-slate-300">
            {byGroup.get(g)!.map((text, i) => (
              <li key={i}>{text}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
