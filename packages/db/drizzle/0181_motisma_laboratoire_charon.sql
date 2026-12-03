-- Appareils de Motisma : comme les Plaques d'Arceus (0174), la quête « Les appareils de Motisma » ne
-- donne plus les cinq appareils (ni argent) : elle ouvre le Laboratoire de Charon, zone du palier
-- des Profondeurs des souterrains (même palier, même durée d'entrée), à choisir à leur place au
-- départ d'une fouille. Les cinq appareils y sont à 2 % chacun par coup de pioche. Même contenu que
-- le seed (sinnoh-quests.ts, underground.ts). Ajouts sans écraser : la table de butin ne s'ajoute
-- que si elle manque (avec les appareils présents dans la version), la zone que si les Profondeurs,
-- la quête et la table sont là ; elle prend le palier et la durée d'entrée des Profondeurs (réglés
-- peut-être dans l'admin) et se range après les zones de ce palier. La récompense, la description
-- et le texte de fin de la quête ne changent que s'ils sont encore ceux d'origine (0157). Suivi
-- dans « À faire ».
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-labo-charon', 'Souterrains — Laboratoire de Charon', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"micro-ondes","chance":0.02,"min":1,"max":1},{"itemId":"lave-linge","chance":0.02,"min":1,"max":1},{"itemId":"refrigerateur","chance":0.02,"min":1,"max":1},{"itemId":"ventilateur","chance":0.02,"min":1,"max":1},{"itemId":"tondeuse","chance":0.02,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
WHERE EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = v."id" AND q."id" = 'motisma')
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord::numeric AS ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
  ),
  deep AS (
    SELECT t.v FROM t WHERE t.v->>'id' = 'profondeurs' LIMIT 1
  ),
  added AS (
    SELECT
      jsonb_build_object(
        'id', 'laboratoire-charon',
        'name', 'Laboratoire de Charon',
        'level', deep.v->'level',
        'minMinutes', deep.v->'minMinutes',
        'lootTableId', 'butin-souterrains-labo-charon',
        'unlock', '{"type":"questCompleted","questId":"motisma"}'::jsonb
      ) AS v,
      (SELECT max(t.ord) FROM t WHERE t.v->'level' = deep.v->'level') + 0.5 AS ord
    FROM deep
  )
  SELECT jsonb_agg(x.v ORDER BY x.ord)
  FROM (SELECT t.v, t.ord FROM t UNION ALL SELECT added.v, added.ord FROM added) x
))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'profondeurs' AND t.value ? 'level' AND t.value ? 'minMinutes'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'laboratoire-charon'
  )
  AND EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = b."content_version_id" AND q."id" = 'motisma')
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-labo-charon');
--> statement-breakpoint
UPDATE "quests"
SET "rewards" = "rewards" || '{"currency":0,"items":[]}'::jsonb
WHERE "id" = 'motisma'
  AND "rewards"->'items' = '[{"itemId":"micro-ondes","quantity":1},{"itemId":"lave-linge","quantity":1},{"itemId":"refrigerateur","quantity":1},{"itemId":"ventilateur","quantity":1},{"itemId":"tondeuse","quantity":1}]'::jsonb
  AND ("rewards"->>'currency')::int = 50000;--> statement-breakpoint
UPDATE "quests"
SET "description" = 'Charon, le scientifique de la Team Galaxie, a mis au point cinq appareils dans lesquels Motisma peut se glisser. Il les cache dans un laboratoire enfoui sous les Éoliennes : terminer la quête ouvre le Laboratoire de Charon des souterrains.'
WHERE "id" = 'motisma'
  AND "description" = 'Charon, le scientifique de la Team Galaxie, a mis au point cinq appareils dans lesquels Motisma peut se glisser. Il les cache aux Éoliennes.';--> statement-breakpoint
UPDATE "quests" q
SET "steps" = (
  SELECT jsonb_agg(
    CASE
      WHEN s.value->>'outcome' = '« Mes chefs-d’œuvre ! » Charon soupire et te remet ses cinq appareils : « Fais-en profiter Motisma. Il en fera meilleur usage que moi. »'
      THEN jsonb_set(s.value, '{outcome}', to_jsonb('« Mes chefs-d’œuvre ! » Charon soupire et te tend la clé de son laboratoire, enfoui sous les Éoliennes : « Mes cinq appareils y sont restés. Au départ d’une fouille dans les souterrains, choisis mon laboratoire à la place des Profondeurs : Motisma en fera meilleur usage que moi. »'::text))
      ELSE s.value
    END
    ORDER BY s.ordinality
  )
  FROM jsonb_array_elements(q."steps") WITH ORDINALITY s
)
WHERE q."id" = 'motisma'
  AND jsonb_typeof(q."steps") = 'array'
  AND jsonb_array_length(q."steps") > 0;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage du Laboratoire de Charon', 'Mise en production des appareils de Motisma dans les souterrains (migration 0181). La quête de forme « Les appareils de Motisma » (Sinnoh, après la Ligue) ne donne plus les cinq appareils : elle ouvre le Laboratoire de Charon, au palier 2 des souterrains avec les Profondeurs (de 2 h à 10 h de fouille), à choisir à leur place au départ. Les cinq appareils y sont à 2 % chacun par coup de pioche : une fouille de 10 h ou plus à 3 Pokémon y donne 24 coups, soit environ 2 à 3 appareils, et chaque appareil un peu plus d’une chance sur trois d’en faire partie. Surveiller s’ils sont trop rares (Admin → Tables de butin, « Souterrains — Laboratoire de Charon ») et si la quête bloque (Charon, niveaux 86 à 90).', NULL);
