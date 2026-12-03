-- Souterrains par paliers : chaque zone a son palier (`level`), et le joueur choisit au départ
-- d'une fouille une zone par palier (son parcours). Les zones du chemin par défaut prennent leur
-- rang dans l'ordre des durées d'entrée (Galeries 1, Profondeurs 2, Cœur de la Terre 3), une
-- destination alternative (`alternativeTo`, 0174) le palier de la zone qu'elle remplaçait
-- (Strates Originelles 3) et perd ce champ. Seules les versions sans palier encore changent.
-- La quête « Les Plaques d'Arceus » ne donne plus rien (ni la Plaque Terre ni argent) : elle
-- ouvre seulement les Strates Originelles, si sa récompense est encore celle de 0174. La tâche de
-- suivi de 0174 est corrigée en conséquence.
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
  ),
  base AS (
    SELECT v->>'id' AS id, dense_rank() OVER (ORDER BY (v->>'minMinutes')::int) AS lvl
    FROM t
    WHERE NOT (v ? 'alternativeTo')
  )
  SELECT coalesce(
    jsonb_agg((t.v - 'alternativeTo') || jsonb_build_object('level', coalesce(own.lvl, alt.lvl, 1)) ORDER BY t.ord),
    '[]'::jsonb
  )
  FROM t
  LEFT JOIN base own ON own.id = t.v->>'id' AND NOT (t.v ? 'alternativeTo')
  LEFT JOIN base alt ON alt.id = t.v->>'alternativeTo'
))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') x
    WHERE x.value ? 'level'
  );--> statement-breakpoint
UPDATE "quests"
SET "rewards" = "rewards" || '{"currency":0,"items":[]}'::jsonb
WHERE "id" = 'plaques-arceus'
  AND "rewards"->'items' = '[{"itemId":"earth-plate","quantity":1}]'::jsonb
  AND ("rewards"->>'currency')::int = 50000;--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = 'Mise en production des Plaques d’Arceus (migrations 0173-0176). La quête de forme « Les Plaques d’Arceus » (Sinnoh, après la quête d’Arceus) ne donne rien d’autre que l’ouverture des Strates Originelles : au départ d’une fouille, le joueur choisit une zone par palier, et les Strates sont au palier 3 avec le Cœur de la Terre (après 10 h). Les 17 Plaques y sont à 1 % chacune par coup de pioche : environ 7 Plaques par fouille de 24 h à 3 Pokémon, chaque Plaque ayant environ une chance sur trois d’en faire partie. Surveiller si elles sont trop rares ou trop faciles à monter au niveau maximal (Admin → Tables de butin, « Souterrains — Strates Originelles »), et si la quête bloque (Basile, niveaux 86 à 90).'
WHERE "title" = 'Équilibrage des Strates Originelles' AND "done_at" IS NULL;
