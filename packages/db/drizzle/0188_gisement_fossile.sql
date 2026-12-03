-- Gisement Fossile : une zone du palier 1 des souterrains, au choix à côté des Galeries et ouverte
-- à tous, où se déterrent les fossiles de Kanto, Hoenn et Sinnoh à ranimer au Musée (4 % par coup
-- de pioche, Vieil Ambre 1,5 %, comme les sites de fouilles des expéditions). Les souterrains
-- s'ouvrent avec Sinnoh : ces trois régions sont alors toutes débloquées. Même contenu que le seed
-- (packages/content/src/seed/underground.ts). Ajouts sans écraser : une table déjà là ne change
-- pas (seuls les fossiles présents dans la version y entrent) ; la zone ne s'ajoute que si sa table
-- est là, au palier et à la durée d'entrée des Galeries (réglés peut-être dans l'admin), après les
-- zones de ce palier. Suivi dans « À faire ».
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", t."id", t."name", coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements(t."entries") WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v CROSS JOIN (VALUES
  ('butin-souterrains-fossiles', 'Souterrains — Gisement Fossile', '[{"itemId":"helix-fossil","chance":0.04,"min":1,"max":1},{"itemId":"dome-fossil","chance":0.04,"min":1,"max":1},{"itemId":"old-amber","chance":0.015,"min":1,"max":1},{"itemId":"root-fossil","chance":0.04,"min":1,"max":1},{"itemId":"claw-fossil","chance":0.04,"min":1,"max":1},{"itemId":"skull-fossil","chance":0.04,"min":1,"max":1},{"itemId":"armor-fossil","chance":0.04,"min":1,"max":1}]'::jsonb)
) AS t("id", "name", "entries")
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord::numeric AS ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
  ),
  first AS (
    SELECT t.v FROM t WHERE t.v->>'id' = 'galeries' LIMIT 1
  ),
  added AS (
    SELECT
      jsonb_build_object(
        'id', 'gisement-fossile',
        'name', 'Gisement Fossile',
        'level', first.v->'level',
        'minMinutes', first.v->'minMinutes',
        'lootTableId', 'butin-souterrains-fossiles'
      ) AS v,
      (SELECT max(t.ord) FROM t WHERE t.v->'level' = first.v->'level') + 0.5 AS ord
    FROM first
  )
  SELECT jsonb_agg(x.v ORDER BY x.ord)
  FROM (SELECT t.v, t.ord FROM t UNION ALL SELECT added.v, added.ord FROM added) x
))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'galeries' AND t.value ? 'level' AND t.value ? 'minMinutes'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'gisement-fossile'
  )
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-fossiles');
--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Fossiles dans les souterrains', 'Mise en production du Gisement Fossile (migration 0188). Nouvelle zone du palier 1 des souterrains, au choix à côté des Galeries et des zones d’artefacts : les 7 fossiles de Kanto, Hoenn et Sinnoh à 4 % par coup de pioche (Vieil Ambre 1,5 %), soit environ 22 % de chances de trouver un fossile donné en une fouille (6 coups de pioche au plus au palier 1). Surveiller si les fossiles deviennent trop courants (Musée, Pokédex) ou si personne ne choisit la zone (Admin → Tables de butin « Souterrains — Gisement Fossile », Souterrains). Ajouter à sa table les fossiles des prochaines régions (Unova…).', NULL);
