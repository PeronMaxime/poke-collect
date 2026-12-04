-- Souterrains : trois tables de butin (objets d'évolution) et les réglages des fouilles, dans
-- chaque version de contenu (publiée et brouillon). Même contenu que le seed
-- (packages/content/src/seed/underground.ts). Ajouts sans écraser : une table déjà là, des
-- réglages déjà posés dans l'admin ou une condition d'onglet déjà choisie ne changent pas. Une
-- table ne garde que les objets connus de sa version. Onglet ouvert avec Sinnoh.
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-galeries', 'Souterrains — Galeries', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"fire-stone","chance":0.02,"min":1,"max":1},{"itemId":"water-stone","chance":0.02,"min":1,"max":1},{"itemId":"thunder-stone","chance":0.02,"min":1,"max":1},{"itemId":"leaf-stone","chance":0.02,"min":1,"max":1},{"itemId":"moon-stone","chance":0.02,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-profondeurs', 'Souterrains — Profondeurs', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"sun-stone","chance":0.015,"min":1,"max":1},{"itemId":"ice-stone","chance":0.015,"min":1,"max":1},{"itemId":"dawn-stone","chance":0.015,"min":1,"max":1},{"itemId":"dusk-stone","chance":0.015,"min":1,"max":1},{"itemId":"shiny-stone","chance":0.015,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-coeur', 'Souterrains — Cœur de la Terre', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"kings-rock","chance":0.006,"min":1,"max":1},{"itemId":"metal-coat","chance":0.006,"min":1,"max":1},{"itemId":"dragon-scale","chance":0.006,"min":1,"max":1},{"itemId":"up-grade","chance":0.006,"min":1,"max":1},{"itemId":"deep-sea-tooth","chance":0.006,"min":1,"max":1},{"itemId":"deep-sea-scale","chance":0.006,"min":1,"max":1},{"itemId":"prism-scale","chance":0.006,"min":1,"max":1},{"itemId":"linking-cord","chance":0.006,"min":1,"max":1},{"itemId":"protector","chance":0.006,"min":1,"max":1},{"itemId":"electirizer","chance":0.006,"min":1,"max":1},{"itemId":"magmarizer","chance":0.006,"min":1,"max":1},{"itemId":"dubious-disc","chance":0.006,"min":1,"max":1},{"itemId":"reaper-cloth","chance":0.006,"min":1,"max":1},{"itemId":"razor-claw","chance":0.006,"min":1,"max":1},{"itemId":"razor-fang","chance":0.006,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{underground}', '{"galleries":1,"maxTeamSize":3,"requiredType":"ground","minMinutes":60,"maxMinutes":1440,"digMinutes":60,"tiers":[{"id":"galeries","name":"Galeries","minMinutes":60,"lootTableId":"butin-souterrains-galeries"},{"id":"profondeurs","name":"Profondeurs","minMinutes":240,"lootTableId":"butin-souterrains-profondeurs"},{"id":"coeur","name":"Cœur de la Terre","minMinutes":480,"lootTableId":"butin-souterrains-coeur"}]}'::jsonb)
WHERE NOT ("data" ? 'underground');--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{tabUnlocks,underground}', '{"type":"regionUnlocked","regionId":"sinnoh"}'::jsonb)
WHERE jsonb_typeof("data" -> 'tabUnlocks') = 'object' AND NOT ("data" -> 'tabUnlocks' ? 'underground');--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{facilityUnlocks,underground}', '[]'::jsonb)
WHERE jsonb_typeof("data" -> 'facilityUnlocks') = 'object' AND NOT ("data" -> 'facilityUnlocks' ? 'underground');
