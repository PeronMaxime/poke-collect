-- Souterrains : deux zones ouvertes à tous par palier (plus celles d'une quête), artefacts et
-- fossiles mêlés aux autres objets au lieu d'avoir leurs zones. Palier 1 : les Galeries gardent
-- les pierres de Kanto, la Grotte Cristalline prend les autres ; palier 2 : les Profondeurs gardent
-- les objets de type, les Cavernes Oubliées prennent les autres objets tenus et la Clé de Voûte (le
-- Laboratoire de Charon ne change pas) ; palier 3 : le Cœur de la Terre garde les objets
-- d'évolution des premières régions, la Faille Magmatique prend ceux de Sinnoh (les Strates
-- Originelles ne changent pas). Les artefacts (les moins chers au palier 1, puis par prix) et les
-- fossiles (courants au palier 1, rares au palier 2) se répartissent entre les deux zones ouvertes
-- à tous de chaque palier ; l'Éboulis, le Filon Scintillant, la Salle Antique et le Gisement
-- Fossile disparaissent avec leurs tables. Même contenu que le seed
-- (packages/content/src/seed/underground.ts). Sans écraser l'admin : un objet déplacé garde sa
-- chance réglée (son entrée est recopiée dans la nouvelle table, puis retirée de l'ancienne
-- seulement s'il y est arrivé) ; les artefacts et fossiles s'ajoutent aux tables qui ne les ont pas
-- encore ; une nouvelle zone se place juste après celle qu'elle dédouble, au même palier et à la
-- même durée d'entrée ; une ancienne table ne se supprime que si plus rien n'y renvoie. Rejouable
-- sans effet. Suivi dans « À faire ».

-- 1. Nouvelles tables : les objets déplacés (avec leur entrée actuelle), puis artefacts et fossiles.
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", t."id", t."name",
  coalesce((
    SELECT jsonb_agg(e.value ORDER BY m.ord)
    FROM jsonb_array_elements_text(t."moved") WITH ORDINALITY AS m(item_id, ord)
    JOIN "loot_tables" s ON s."content_version_id" = v."id" AND s."id" = t."source"
    CROSS JOIN LATERAL jsonb_array_elements(s."entries") AS e(value)
    WHERE e.value->>'itemId' = m.item_id
  ), '[]'::jsonb)
  || coalesce((
    SELECT jsonb_agg(e.value ORDER BY e.ordinality)
    FROM jsonb_array_elements(t."mixed") WITH ORDINALITY AS e
    WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
  ), '[]'::jsonb)
FROM "content_versions" v CROSS JOIN (VALUES
  ('butin-souterrains-grotte-cristalline', 'Souterrains — Grotte Cristalline', 'butin-souterrains-galeries',
   '["sun-stone","ice-stone","dawn-stone","dusk-stone","shiny-stone"]'::jsonb,
   '[{"itemId":"tiny-mushroom","chance":0.06,"min":1,"max":1},{"itemId":"beach-glass","chance":0.06,"min":1,"max":1},{"itemId":"stardust","chance":0.04,"min":1,"max":1},{"itemId":"gold-leaf","chance":0.04,"min":1,"max":1},{"itemId":"dome-fossil","chance":0.04,"min":1,"max":1},{"itemId":"root-fossil","chance":0.04,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-cavernes-oubliees', 'Souterrains — Cavernes Oubliées', 'butin-souterrains-profondeurs',
   '["quick-claw","scope-lens","muscle-band","wise-glasses","expert-belt","lucky-egg","amulet-coin","soothe-bell","leftovers","odd-keystone"]'::jsonb,
   '[{"itemId":"strange-souvenir","chance":0.015,"min":1,"max":1},{"itemId":"rare-bone","chance":0.015,"min":1,"max":1},{"itemId":"nugget","chance":0.01,"min":1,"max":1},{"itemId":"balm-mushroom","chance":0.01,"min":1,"max":1},{"itemId":"armor-fossil","chance":0.015,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-faille-magmatique', 'Souterrains — Faille Magmatique', 'butin-souterrains-coeur',
   '["protector","electirizer","magmarizer","dubious-disc","reaper-cloth","razor-claw","razor-fang"]'::jsonb,
   '[{"itemId":"pearl-string","chance":0.008,"min":1,"max":1},{"itemId":"big-nugget","chance":0.006,"min":1,"max":1},{"itemId":"relic-band","chance":0.002,"min":1,"max":1},{"itemId":"relic-crown","chance":0.001,"min":1,"max":1}]'::jsonb)
) AS t("id", "name", "source", "moved", "mixed")
WHERE EXISTS (SELECT 1 FROM "loot_tables" s WHERE s."content_version_id" = v."id" AND s."id" = t."source")
ON CONFLICT DO NOTHING;
--> statement-breakpoint
-- 2. Les objets arrivés dans une nouvelle table quittent leur ancienne.
UPDATE "loot_tables" s
SET "entries" = coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements(s."entries") WITH ORDINALITY AS e
  WHERE NOT (t."moved" ? (e.value->>'itemId') AND EXISTS (
    SELECT 1 FROM "loot_tables" d, jsonb_array_elements(d."entries") de
    WHERE d."content_version_id" = s."content_version_id" AND d."id" = t."dest"
      AND de->>'itemId' = e.value->>'itemId'
  ))
), '[]'::jsonb)
FROM (VALUES
  ('butin-souterrains-galeries', 'butin-souterrains-grotte-cristalline',
   '["sun-stone","ice-stone","dawn-stone","dusk-stone","shiny-stone"]'::jsonb),
  ('butin-souterrains-profondeurs', 'butin-souterrains-cavernes-oubliees',
   '["quick-claw","scope-lens","muscle-band","wise-glasses","expert-belt","lucky-egg","amulet-coin","soothe-bell","leftovers","odd-keystone"]'::jsonb),
  ('butin-souterrains-coeur', 'butin-souterrains-faille-magmatique',
   '["protector","electirizer","magmarizer","dubious-disc","reaper-cloth","razor-claw","razor-fang"]'::jsonb)
) AS t("source", "dest", "moved")
WHERE s."id" = t."source";
--> statement-breakpoint
-- 3. Artefacts et fossiles ajoutés aux zones gardées, s'ils n'y sont pas déjà.
UPDATE "loot_tables" l
SET "entries" = l."entries" || coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements(t."mixed") WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = l."content_version_id" AND i."id" = e.value->>'itemId')
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(l."entries") x WHERE x->>'itemId' = e.value->>'itemId')
), '[]'::jsonb)
FROM (VALUES
  ('butin-souterrains-galeries',
   '[{"itemId":"polished-mud-ball","chance":0.06,"min":1,"max":1},{"itemId":"silver-leaf","chance":0.06,"min":1,"max":1},{"itemId":"pearl","chance":0.04,"min":1,"max":1},{"itemId":"relic-copper","chance":0.04,"min":1,"max":1},{"itemId":"helix-fossil","chance":0.04,"min":1,"max":1},{"itemId":"claw-fossil","chance":0.04,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-profondeurs',
   '[{"itemId":"big-mushroom","chance":0.015,"min":1,"max":1},{"itemId":"star-piece","chance":0.015,"min":1,"max":1},{"itemId":"big-pearl","chance":0.01,"min":1,"max":1},{"itemId":"relic-silver","chance":0.01,"min":1,"max":1},{"itemId":"skull-fossil","chance":0.015,"min":1,"max":1},{"itemId":"old-amber","chance":0.008,"min":1,"max":1}]'::jsonb),
  ('butin-souterrains-coeur',
   '[{"itemId":"relic-gold","chance":0.01,"min":1,"max":1},{"itemId":"comet-shard","chance":0.008,"min":1,"max":1},{"itemId":"relic-vase","chance":0.003,"min":1,"max":1},{"itemId":"relic-statue","chance":0.0015,"min":1,"max":1}]'::jsonb)
) AS t("id", "mixed")
WHERE l."id" = t."id";
--> statement-breakpoint
-- 4. Zones : les anciennes zones d'artefacts et de fossiles retirées, chaque nouvelle zone placée
-- juste après celle qu'elle dédouble (même palier, même durée d'entrée), si sa table est là.
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord::numeric AS ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
    WHERE e.value->>'id' NOT IN ('eboulis', 'filon-scintillant', 'salle-antique', 'gisement-fossile')
  ),
  added AS (
    SELECT
      jsonb_build_object(
        'id', n."id",
        'name', n."name",
        'level', a.v->'level',
        'minMinutes', a.v->'minMinutes',
        'lootTableId', n."table"
      ) AS v,
      a.ord + 0.5 AS ord
    FROM (VALUES
      ('grotte-cristalline', 'Grotte Cristalline', 'butin-souterrains-grotte-cristalline', 'galeries'),
      ('cavernes-oubliees', 'Cavernes Oubliées', 'butin-souterrains-cavernes-oubliees', 'profondeurs'),
      ('faille-magmatique', 'Faille Magmatique', 'butin-souterrains-faille-magmatique', 'coeur')
    ) AS n("id", "name", "table", "after")
    JOIN t a ON a.v->>'id' = n."after" AND a.v ? 'level' AND a.v ? 'minMinutes'
    WHERE NOT EXISTS (SELECT 1 FROM t WHERE t.v->>'id' = n."id")
      AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = n."table")
  )
  SELECT coalesce(jsonb_agg(x.v ORDER BY x.ord), '[]'::jsonb)
  FROM (SELECT t.v, t.ord FROM t UNION ALL SELECT added.v, added.ord FROM added) x
))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array';
--> statement-breakpoint
-- 5. Les tables des anciennes zones, si plus rien n'y renvoie.
DELETE FROM "loot_tables" l
WHERE l."id" IN ('butin-souterrains-eboulis', 'butin-souterrains-filon', 'butin-souterrains-salle-antique', 'butin-souterrains-fossiles')
  AND NOT EXISTS (
    SELECT 1 FROM "balance_settings" b, jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE b."content_version_id" = l."content_version_id" AND t.value->>'lootTableId' = l."id"
  )
  AND NOT EXISTS (SELECT 1 FROM "zones" z WHERE z."content_version_id" = l."content_version_id" AND z."loot_table_id" = l."id")
  AND NOT EXISTS (SELECT 1 FROM "trainers" r WHERE r."content_version_id" = l."content_version_id" AND r."loot_table_id" = l."id")
  AND NOT EXISTS (SELECT 1 FROM "dungeons" d WHERE d."content_version_id" = l."content_version_id" AND d."loot_table_id" = l."id");
--> statement-breakpoint
-- 6. « À faire » : les suivis des zones d'artefacts et du Gisement Fossile (0187, 0188) sont
-- remplacés par celui de la nouvelle répartition.
UPDATE "admin_tasks" SET "done_at" = now(), "updated_at" = now()
WHERE "done_at" IS NULL AND "title" IN ('Équilibrage des artefacts', 'Fossiles dans les souterrains');
--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Zones des souterrains : artefacts et fossiles mêlés', 'Mise en production de la nouvelle répartition des souterrains (migration 0189 ; remplace les suivis des artefacts et du Gisement Fossile). Deux zones ouvertes à tous par palier : Galeries (pierres de Kanto) ou Grotte Cristalline (autres pierres) ; Profondeurs (objets de type) ou Cavernes Oubliées (autres objets tenus, Clé de Voûte), plus le Laboratoire de Charon ; Cœur de la Terre (objets d’évolution des premières régions) ou Faille Magmatique (ceux de Sinnoh), plus les Strates Originelles. Artefacts et fossiles n’ont plus de zone à eux : palier 1, les 8 artefacts les moins chers (6 %, 4 % à 1 000) et 4 fossiles courants (4 %) ; palier 2, les 8 de prix moyen (1,5 % ou 1 %) et les fossiles de Sinnoh et le Vieil Ambre (1,5 %, 0,8 %) ; palier 3, les 8 plus chers (de 1 % à 0,1 %). Le palier 1 ne compte que 6 coups de pioche, le 2 jusqu’à 24, le 3 jusqu’à 42. Surveiller les gains des artefacts du palier 3 (environ 30 000 par fouille de 24 h en moyenne dans chaque zone) et la rareté des fossiles (Admin → Tables de butin « Souterrains — … »).', NULL);
