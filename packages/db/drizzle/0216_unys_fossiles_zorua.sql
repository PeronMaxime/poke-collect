-- Unys, suite de 0214 : les Fossiles Couvercle et Plume s'ajoutent aux souterrains (Profondeurs et
-- Cavernes Oubliées, 1,5 % par coup de pioche comme les fossiles rares), mais seulement pour les
-- joueurs qui ont débloqué Unys : butin supplémentaire à condition (`extraLoot` d'une zone des
-- souterrains). Zorua devient un lot du casino (au prix de Porygon, une fois Unys débloquée, rangé
-- après Motisma) et ne se rencontre plus en expédition (Forêt des Illusions). Les tâches « À faire »
-- devenues sans objet sont retirées. Versions publiées et brouillons qui ont Unys ; rien n'est
-- écrasé (ajouts s'ils manquent, Forêt des Illusions seulement si l'admin n'y a pas touché).
-- Idempotente.
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-profondeurs-unys', 'Souterrains — Profondeurs (Unys)', '[{"itemId":"cover-fossil","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'unys'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-cavernes-unys', 'Souterrains — Cavernes Oubliées (Unys)', '[{"itemId":"plume-fossil","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'unys'
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Butins supplémentaires des deux zones, si elles existent et n'en ont pas encore.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{underground,tiers}',
  (
    SELECT jsonb_agg(
      CASE
        WHEN t->>'id' = 'profondeurs' AND NOT t ? 'extraLoot' THEN t || '{"extraLoot":[{"id":"profondeurs-unys","lootTableId":"butin-souterrains-profondeurs-unys","unlock":{"type":"regionUnlocked","regionId":"unys"}}]}'::jsonb
        WHEN t->>'id' = 'cavernes-oubliees' AND NOT t ? 'extraLoot' THEN t || '{"extraLoot":[{"id":"cavernes-oubliees-unys","lootTableId":"butin-souterrains-cavernes-unys","unlock":{"type":"regionUnlocked","regionId":"unys"}}]}'::jsonb
        ELSE t
      END
      ORDER BY i
    )
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS x(t, i)
  )
)
FROM "content_versions" v
WHERE v."id" = b."content_version_id"
  AND v."status" IN ('published', 'draft')
  AND EXISTS (SELECT 1 FROM "regions" r WHERE r."content_version_id" = b."content_version_id" AND r."id" = 'unys')
  AND jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') AS t
    WHERE t->>'id' IN ('profondeurs', 'cavernes-oubliees') AND NOT t ? 'extraLoot'
  );--> statement-breakpoint
-- Lot Zorua, au prix actuel de Porygon (1 000 jetons à défaut), juste après Motisma (à la fin
-- sinon), s'il n'existe pas encore.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{casino,prizes}',
  (
    WITH old AS (
      SELECT p, i::numeric AS pos
      FROM jsonb_array_elements(b."data"->'casino'->'prizes') WITH ORDINALITY AS t(p, i)
    ),
    anchor AS (
      SELECT coalesce((SELECT pos FROM old WHERE p->>'id' = 'rotom'), (SELECT max(pos) FROM old), 0) AS pos
    ),
    zorua AS (
      SELECT jsonb_build_object(
        'id', 'zorua',
        'reward', jsonb_build_object('type', 'pokemon', 'speciesId', 570, 'level', 5),
        'coins', coalesce((SELECT (p->>'coins')::int FROM old WHERE p->>'id' = 'porygon'), 1000),
        'unlock', jsonb_build_object('type', 'regionUnlocked', 'regionId', 'unys')
      ) AS p, anchor.pos + 0.5 AS pos
      FROM anchor
    )
    SELECT jsonb_agg(all_prizes.p ORDER BY all_prizes.pos)
    FROM (SELECT p, pos FROM old UNION ALL SELECT p, pos FROM zorua) AS all_prizes
  )
)
FROM "content_versions" v
WHERE v."id" = b."content_version_id"
  AND v."status" IN ('published', 'draft')
  AND EXISTS (SELECT 1 FROM "regions" r WHERE r."content_version_id" = b."content_version_id" AND r."id" = 'unys')
  AND jsonb_typeof(b."data"->'casino'->'prizes') = 'array'
  AND NOT b."data"->'casino'->'prizes' @> '[{"id": "zorua"}]'::jsonb;--> statement-breakpoint
-- Forêt des Illusions sans Zorua (Zoroark gardé, un peu plus fréquent), si l'admin n'y a pas touché.
UPDATE "zones" SET "encounters" = '[{"speciesId":588,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":616,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":546,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":548,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":590,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":214,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":127,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":538,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":539,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":571,"weight":3,"minLevel":32,"maxLevel":34}]'::jsonb
WHERE "id" = 'foret-des-illusions' AND "encounters" IS NOT DISTINCT FROM '[{"speciesId":588,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":616,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":546,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":548,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":590,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":214,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":127,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":538,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":539,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":570,"weight":3,"minLevel":26,"maxLevel":30},{"speciesId":571,"weight":2,"minLevel":32,"maxLevel":34}]'::jsonb;--> statement-breakpoint
UPDATE "zones" SET "description" = 'Une forêt au bout de la Route 16, où les promeneurs entendent des voix et croisent des gens qui n’existent pas. Des Zoroark s’y amusent à tromper les visiteurs.'
WHERE "id" = 'foret-des-illusions' AND "description" = 'Une forêt au bout de la Route 16, où les promeneurs entendent des voix et croisent des gens qui n’existent pas. Des Zorua s’y amusent à tromper les visiteurs.';--> statement-breakpoint
-- Zorua ne se rencontre plus nulle part ailleurs en expédition (une zone n'est jamais vidée).
WITH kept AS (
  SELECT z.id, z.content_version_id,
    COALESCE(jsonb_agg(e ORDER BY ord) FILTER (WHERE (e->>'speciesId')::int <> 570), '[]'::jsonb) AS encounters,
    COUNT(*) FILTER (WHERE (e->>'speciesId')::int = 570) AS removed
  FROM "zones" z
  JOIN "content_versions" v ON v.id = z.content_version_id AND v.status IN ('published', 'draft')
  CROSS JOIN LATERAL jsonb_array_elements(z.encounters) WITH ORDINALITY AS t(e, ord)
  GROUP BY z.id, z.content_version_id
)
UPDATE "zones" z
SET "encounters" = k.encounters
FROM kept k
WHERE z.id = k.id
  AND z.content_version_id = k.content_version_id
  AND k.removed > 0
  AND jsonb_array_length(k.encounters) > 0;--> statement-breakpoint
-- Tâches devenues sans objet : le lot de casino d'Unys est fait ; les objets d'évolution d'Unys
-- étaient déjà obtenables (souterrains, coffres de guilde, butin).
DELETE FROM "admin_tasks"
WHERE "title" IN ('Unys : lot de casino', 'Unys : objets d’évolution à rendre obtenables');
