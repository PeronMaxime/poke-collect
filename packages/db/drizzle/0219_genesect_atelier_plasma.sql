-- Modules de Genesect : comme les appareils de Motisma (0181) et les Plaques d'Arceus (0174), la
-- quête « Les Modules de Genesect » ne donne plus les quatre modules (ni argent) : elle ouvre
-- l'Atelier Plasma, zone du palier du Cœur de la Terre des souterrains (même palier, même durée
-- d'entrée), à choisir à sa place au départ d'une fouille. Les quatre modules y sont à 2 % chacun
-- par coup de pioche. Même contenu que le seed (unys-quests.ts, underground.ts). Ajouts sans
-- écraser : la table de butin ne s'ajoute que si elle manque (avec les modules présents dans la
-- version), la zone que si le Cœur de la Terre, la quête et la table sont là ; elle prend le palier
-- et la durée d'entrée du Cœur de la Terre (réglés peut-être dans l'admin) et se range après les
-- zones de ce palier. La récompense, la description et le texte de fin de la quête ne changent que
-- s'ils sont encore ceux d'origine (0214). Suivi dans « À faire ».
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-atelier-plasma', 'Souterrains — Atelier Plasma', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"douse-drive","chance":0.02,"min":1,"max":1},{"itemId":"shock-drive","chance":0.02,"min":1,"max":1},{"itemId":"burn-drive","chance":0.02,"min":1,"max":1},{"itemId":"chill-drive","chance":0.02,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
WHERE EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = v."id" AND q."id" = 'genesect-modules')
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord::numeric AS ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
  ),
  core AS (
    SELECT t.v FROM t WHERE t.v->>'id' = 'coeur' LIMIT 1
  ),
  added AS (
    SELECT
      jsonb_build_object(
        'id', 'atelier-plasma',
        'name', 'Atelier Plasma',
        'level', core.v->'level',
        'minMinutes', core.v->'minMinutes',
        'lootTableId', 'butin-souterrains-atelier-plasma',
        'unlock', '{"type":"questCompleted","questId":"genesect-modules"}'::jsonb
      ) AS v,
      (SELECT max(t.ord) FROM t WHERE t.v->'level' = core.v->'level') + 0.5 AS ord
    FROM core
  )
  SELECT jsonb_agg(x.v ORDER BY x.ord)
  FROM (SELECT t.v, t.ord FROM t UNION ALL SELECT added.v, added.ord FROM added) x
))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'coeur' AND t.value ? 'level' AND t.value ? 'minMinutes'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'atelier-plasma'
  )
  AND EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = b."content_version_id" AND q."id" = 'genesect-modules')
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-atelier-plasma');
--> statement-breakpoint
UPDATE "quests"
SET "rewards" = "rewards" || '{"currency":0,"items":[]}'::jsonb
WHERE "id" = 'genesect-modules'
  AND "rewards"->'items' = '[{"itemId":"douse-drive","quantity":1},{"itemId":"shock-drive","quantity":1},{"itemId":"burn-drive","quantity":1},{"itemId":"chill-drive","quantity":1}]'::jsonb
  AND ("rewards"->>'currency')::int = 50000;--> statement-breakpoint
UPDATE "quests"
SET "description" = 'La Team Plasma avait conçu quatre modules pour le canon de Genesect. Un de ses scientifiques les garde encore dans un atelier creusé sous Unys : terminer la quête ouvre l’Atelier Plasma des souterrains.'
WHERE "id" = 'genesect-modules'
  AND "description" = 'La Team Plasma avait conçu quatre modules pour le canon de Genesect. Un de ses scientifiques les garde encore dans le Labo P2.';--> statement-breakpoint
UPDATE "quests" q
SET "steps" = (
  SELECT jsonb_agg(
    CASE
      WHEN s.value->>'outcome' = '« Mon chef-d’œuvre, entre tes mains… » Achille te tend les quatre modules : « Fais-en tenir un à Genesect, et son canon changera. »'
      THEN jsonb_set(s.value, '{outcome}', to_jsonb('« Mon chef-d’œuvre, entre tes mains… » Achille te tend la clé de son atelier, creusé bien plus bas que la Grotte Électrolithe : « Mes quatre modules y sont restés. Au départ d’une fouille dans les souterrains, choisis mon atelier à la place du Cœur de la Terre : fais-en tenir un à Genesect, et son canon changera. »'::text))
      ELSE s.value
    END
    ORDER BY s.ordinality
  )
  FROM jsonb_array_elements(q."steps") WITH ORDINALITY s
)
WHERE q."id" = 'genesect-modules'
  AND jsonb_typeof(q."steps") = 'array'
  AND jsonb_array_length(q."steps") > 0;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage de l’Atelier Plasma', 'Mise en production d’Unys (migration 0219). La quête de forme « Les Modules de Genesect » (Unys, après Genesect) ne donne pas les quatre modules : elle ouvre l’Atelier Plasma, au palier 3 des souterrains avec le Cœur de la Terre (après 10 h de fouille), à choisir à sa place au départ. Les quatre modules y sont à 2 % chacun par coup de pioche : une fouille de 24 h à 3 Pokémon y donne 42 coups, soit environ 3 modules, et chaque module un peu plus d’une chance sur deux d’en faire partie. Surveiller s’ils sont trop rares (Admin → Tables de butin, « Souterrains — Atelier Plasma ») et si la quête bloque (Achille, niveaux 86 à 90).', NULL);
