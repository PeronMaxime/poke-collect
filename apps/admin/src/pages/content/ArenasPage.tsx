import { useState } from 'react';
import { DEFAULT_ARENA_SETTINGS, arenaSettingsSchema } from '@poke/content';
import type { ArenaSettings } from '@poke/content';
import { arenaStakes } from '@poke/game-core';
import { WithWorkingVersion } from '../../components/EntityPage';
import { Field, NumberInput, Section, validate } from '../../components/forms/fields';
import { SettingsPage } from '../../components/SettingsPage';
import type { WorkingVersion } from '../../lib/content';
import { useSaveBalance } from '../../lib/content';

/**
 * Page « Arènes » : réglages des arènes des joueurs (balance.arenas) — taille des équipes,
 * renommées (départ, points en jeu), Points Combat, délais entre deux combats et temps imparti,
 * avec un aperçu des enjeux selon l'écart de renommée.
 */

/** Champs numériques de la page, dans l'ordre, avec leur libellé, leur unité et leur aide. */
const FIELDS: { key: keyof ArenaSettings; label: string; unit?: string; hint?: string }[] = [
  {
    key: 'maxTeamSize',
    label: 'Pokémon par équipe',
    hint: 'Au plus, pour l’arène comme pour le challenger.',
  },
  { key: 'startingRenown', label: 'Renommée de départ', hint: 'Dans les deux renommées.' },
  {
    key: 'renownK',
    label: 'Renommée en jeu',
    hint: 'Coefficient K (Elo) : à renommée égale, le vainqueur gagne K / 2, le vaincu perd autant.',
  },
  {
    key: 'battlePoints',
    label: 'Points Combat',
    unit: 'PC',
    hint: 'D’une victoire à renommée égale ; de 0 à 2 fois plus selon l’écart.',
  },
  {
    key: 'cooldownMinutes',
    label: 'Repos entre deux combats',
    unit: 'min',
    hint: 'Toutes arènes confondues.',
  },
  { key: 'sameArenaHours', label: 'Avant de redéfier la même arène', unit: 'h' },
  { key: 'baseTimeSeconds', label: 'Temps imparti de base', unit: 's' },
  { key: 'timePerPokemonSeconds', label: 'Temps en plus par Pokémon de l’arène', unit: 's' },
];

/** Écarts de renommée (challenger − arène) de l'aperçu des enjeux. */
const GAPS = [-400, -200, 0, 200, 400];

/** Page « Arènes » de l'admin. */
export function ArenasSettingsPage() {
  return (
    <WithWorkingVersion>
      {(w) => <ArenasEditor key={w.version.id} working={w} />}
    </WithWorkingVersion>
  );
}

function ArenasEditor({ working }: { working: WorkingVersion }) {
  const balance = working.content.balance;
  const initial = balance.arenas;
  const [arenas, setArenas] = useState<ArenaSettings>(initial);
  const save = useSaveBalance(working.version.id);
  const { valid, errors } = validate(arenaSettingsSchema, arenas);
  const editable = working.editable;
  return (
    <SettingsPage
      title="Arènes"
      description="Arènes des joueurs (onglet « Arènes », débloqué dans Progression) : chaque joueur choisit l’équipe qui défend son arène, les autres l’affrontent contre l’ordinateur. Le challenger joue sa renommée de dresseur contre la renommée de champion du propriétaire, comme un classement Elo ; une victoire lui rapporte aussi des Points Combat, dépensés dans la boutique de combat (articles en Points Combat de la Boutique)."
      working={working}
      save={save}
      dirty={JSON.stringify(arenas) !== JSON.stringify(initial)}
      valid={valid}
      onCancel={() => setArenas(initial)}
      onSave={() => save.mutate({ ...balance, arenas })}
      extraActions={
        <button
          className="btn-ghost"
          disabled={!editable}
          onClick={() => setArenas(DEFAULT_ARENA_SETTINGS)}
        >
          Réglages par défaut
        </button>
      }
    >
      <Section title="Réglages">
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <Field key={f.key} label={f.label} hint={f.hint} error={errors.get(f.key)}>
              <NumberInput
                value={arenas[f.key]}
                unit={f.unit}
                min={0}
                disabled={!editable}
                onChange={(v) => setArenas({ ...arenas, [f.key]: v })}
              />
            </Field>
          ))}
        </div>
      </Section>
      <Section title="Enjeux selon l’écart de renommée">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="py-1">Challenger − arène</th>
              <th>Victoire</th>
              <th>Points Combat</th>
              <th>Défaite</th>
            </tr>
          </thead>
          <tbody>
            {GAPS.map((gap) => {
              const s = arenaStakes(arenas, arenas.startingRenown + gap, arenas.startingRenown);
              return (
                <tr key={gap} className="border-t border-slate-200 dark:border-slate-700">
                  <td className="py-1">{gap > 0 ? `+${gap}` : gap}</td>
                  <td>+{s.win.renown}</td>
                  <td>{s.win.battlePoints} PC</td>
                  <td>−{s.loss.renown}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>
    </SettingsPage>
  );
}
