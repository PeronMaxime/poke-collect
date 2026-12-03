-- Artefacts : 24 trésors des souterrains (champignons, perles, pépites, vieilles pièces…), faits
-- pour être vendus (catégorie « artifact », rubrique « Artefacts » du Sac), dans chaque version de
-- contenu ; trois zones d'artefacts au palier 1 des souterrains, au choix à côté des Galeries et
-- ouvertes à tous, rangées par prix de vente (Éboulis, Filon Scintillant, Salle Antique), chacune
-- avec sa table de butin ; la collection « Artefacts » (un exemplaire de chacun à déposer, +3 %
-- d'argent), dans les versions qui ont Sinnoh. Même contenu que le seed
-- (packages/content/src/seed/artifacts.ts). Ajouts sans écraser : un objet, une table ou une
-- collection déjà là ne change pas ; une zone ne s'ajoute que si sa table est là, au palier et à la
-- durée d'entrée des Galeries (réglés peut-être dans l'admin), après les zones de ce palier. Suivi
-- dans « À faire ».
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
SELECT v."id", i.* FROM "content_versions" v CROSS JOIN (VALUES
  ('polished-mud-ball', 'Boulette de Boue', 'Une boulette de boue si bien polie qu’elle brille de mille feux. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'common', 200, '[]'::jsonb),
  ('tiny-mushroom', 'Petit Champi', 'Un petit champignon assez rare. Il est plutôt populaire auprès de certains gourmets. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'common', 250, '[]'::jsonb),
  ('beach-glass', 'Galet de Verre', 'Un morceau de verre coloré arrondi par les vagues. Sa texture est légèrement rugueuse. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'common', 300, '[]'::jsonb),
  ('silver-leaf', 'Feuille Argentée', 'Une feuille argentée mystérieuse. Elle ne semble appartenir à aucun arbre connu. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'common', 500, '[]'::jsonb),
  ('pearl', 'Perle', 'Une petite perle qui brille d’une jolie couleur argent. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'uncommon', 1000, '[]'::jsonb),
  ('stardust', 'Poussière Étoile', 'Du sable rouge ravissant, aux grains très fins. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'uncommon', 1000, '[]'::jsonb),
  ('gold-leaf', 'Feuille Dorée', 'Une feuille dorée mystérieuse. Elle ne semble appartenir à aucun arbre connu. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'uncommon', 1000, '[]'::jsonb),
  ('relic-copper', 'Vieux Sou', 'Une pièce de cuivre d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'uncommon', 1000, '[]'::jsonb),
  ('strange-souvenir', 'Bibelot Bizarre', 'Un ornement à l’image d’un Pokémon vénéré depuis des temps immémoriaux dans une contrée lointaine. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'uncommon', 1500, '[]'::jsonb),
  ('big-mushroom', 'Gros Champi', 'Un grand champignon assez rare. Il est très populaire auprès de certains gourmets. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 2500, '[]'::jsonb),
  ('rare-bone', 'Os Rare', 'Un os d’une grande valeur pour l’archéologie Pokémon. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 2500, '[]'::jsonb),
  ('star-piece', 'Morceau d’Étoile', 'Un fragment de gemme qui brille d’un éclat rouge. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 3000, '[]'::jsonb),
  ('big-pearl', 'Grande Perle', 'Une grosse perle qui brille d’une jolie couleur argent. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 4000, '[]'::jsonb),
  ('nugget', 'Pépite', 'Une pépite d’or pur qui brille d’un éclat magnifique. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 5000, '[]'::jsonb),
  ('relic-silver', 'Vieil Écu', 'Une pièce d’argent d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 5000, '[]'::jsonb),
  ('balm-mushroom', 'Champi Suave', 'Un champignon rare qui répand un agréable parfum autour de lui. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'rare', 6250, '[]'::jsonb),
  ('relic-gold', 'Vieux Ducat', 'Une pièce d’or d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'epic', 10000, '[]'::jsonb),
  ('pearl-string', 'Perle Triple', 'Une grappe de perles brillant d’une jolie couleur argent. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'epic', 15000, '[]'::jsonb),
  ('comet-shard', 'Morceau Comète', 'Un fragment de comète, tombé au sol quand elle traversait l’atmosphère. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'epic', 15000, '[]'::jsonb),
  ('big-nugget', 'Maxi Pépite', 'Une grosse pépite d’or pur qui brille d’un éclat magnifique. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'epic', 20000, '[]'::jsonb),
  ('relic-vase', 'Vieux Vase', 'Un vase d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'legendary', 50000, '[]'::jsonb),
  ('relic-band', 'Vieux Bijou', 'Un bijou d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'legendary', 100000, '[]'::jsonb),
  ('relic-statue', 'Vieux Santon', 'Une statuette d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'legendary', 200000, '[]'::jsonb),
  ('relic-crown', 'Vieux Tortil', 'Une couronne d’une civilisation vieille de plus de 3 000 ans. Un artefact des souterrains, à vendre ou à déposer dans sa collection.', NULL::text, 'artifact', 'legendary', 300000, '[]'::jsonb)
) AS i("id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", t."id", t."name", coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements(t."entries") WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v CROSS JOIN (VALUES
  ('butin-souterrains-eboulis', 'Souterrains — Éboulis', '[{"itemId":"polished-mud-ball","chance":0.06,"min":1,"max":1},{"itemId":"tiny-mushroom","chance":0.06,"min":1,"max":1},{"itemId":"beach-glass","chance":0.06,"min":1,"max":1},{"itemId":"silver-leaf","chance":0.06,"min":1,"max":1},{"itemId":"pearl","chance":0.06,"min":1,"max":1},{"itemId":"stardust","chance":0.06,"min":1,"max":1},{"itemId":"gold-leaf","chance":0.06,"min":1,"max":1},{"itemId":"relic-copper","chance":0.06,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-filon', 'Souterrains — Filon Scintillant', '[{"itemId":"strange-souvenir","chance":0.04,"min":1,"max":1},{"itemId":"big-mushroom","chance":0.04,"min":1,"max":1},{"itemId":"rare-bone","chance":0.04,"min":1,"max":1},{"itemId":"star-piece","chance":0.04,"min":1,"max":1},{"itemId":"big-pearl","chance":0.04,"min":1,"max":1},{"itemId":"nugget","chance":0.04,"min":1,"max":1},{"itemId":"relic-silver","chance":0.04,"min":1,"max":1},{"itemId":"balm-mushroom","chance":0.04,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-salle-antique', 'Souterrains — Salle Antique', '[{"itemId":"relic-gold","chance":0.03,"min":1,"max":1},{"itemId":"pearl-string","chance":0.025,"min":1,"max":1},{"itemId":"comet-shard","chance":0.025,"min":1,"max":1},{"itemId":"big-nugget","chance":0.02,"min":1,"max":1},{"itemId":"relic-vase","chance":0.01,"min":1,"max":1},{"itemId":"relic-band","chance":0.006,"min":1,"max":1},{"itemId":"relic-statue","chance":0.004,"min":1,"max":1},{"itemId":"relic-crown","chance":0.003,"min":1,"max":1}]'::jsonb)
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
        'id', 'eboulis',
        'name', 'Éboulis',
        'level', first.v->'level',
        'minMinutes', first.v->'minMinutes',
        'lootTableId', 'butin-souterrains-eboulis'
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
    WHERE t.value->>'id' = 'eboulis'
  )
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-eboulis');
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
        'id', 'filon-scintillant',
        'name', 'Filon Scintillant',
        'level', first.v->'level',
        'minMinutes', first.v->'minMinutes',
        'lootTableId', 'butin-souterrains-filon'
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
    WHERE t.value->>'id' = 'filon-scintillant'
  )
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-filon');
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
        'id', 'salle-antique',
        'name', 'Salle Antique',
        'level', first.v->'level',
        'minMinutes', first.v->'minMinutes',
        'lootTableId', 'butin-souterrains-salle-antique'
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
    WHERE t.value->>'id' = 'salle-antique'
  )
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-salle-antique');
--> statement-breakpoint
INSERT INTO "collections" ("content_version_id", "id", "order", "name", "description", "species_ids", "rewards", "region_id", "form_ids", "item_ids")
SELECT r."content_version_id", 'artefacts', 0, 'Artefacts', 'Dépose un exemplaire de chaque artefact trouvé dans les souterrains.', '[]'::jsonb, '{"currency":0,"items":[],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[{"type":"money","percent":3}]}'::jsonb, 'sinnoh', '[]'::jsonb, coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('["polished-mud-ball","tiny-mushroom","beach-glass","silver-leaf","pearl","stardust","gold-leaf","relic-copper","strange-souvenir","big-mushroom","rare-bone","star-piece","big-pearl","nugget","relic-silver","balm-mushroom","relic-gold","pearl-string","comet-shard","big-nugget","relic-vase","relic-band","relic-statue","relic-crown"]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = r."content_version_id" AND i."id" = e.value #>> '{}')
), '[]'::jsonb)
FROM "regions" r
WHERE r."id" = 'sinnoh'
ON CONFLICT DO NOTHING;
--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage des artefacts', 'Mise en production des artefacts (migrations 0186-0187). 24 artefacts à vendre, dans trois zones du palier 1 des souterrains au choix à côté des Galeries : Éboulis (8 artefacts de 200 à 1 000, 6 % chacun par coup de pioche), Filon Scintillant (8 de 1 500 à 6 250, 4 %), Salle Antique (8 de 10 000 à 300 000, de 3 % à 0,3 %). Le palier 1 ne dure que deux heures : 6 coups de pioche au plus à trois Pokémon, soit environ 2 300 / 7 000 / 25 000 d’argent par fouille selon la zone, et un Vieux Tortil environ une fouille sur 55. Surveiller si la Salle Antique écrase les autres zones (argent) ou si la collection « Artefacts » (+3 % d’argent) est trop longue à finir (Admin → Tables de butin « Souterrains — … », Objets, Progression → Collections).', NULL);
