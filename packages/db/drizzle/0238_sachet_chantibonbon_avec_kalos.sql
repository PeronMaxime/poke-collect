-- Sachet Senteur et Chantibonbon : trouvables dans les souterrains seulement une fois Kalos
-- débloquée, comme ses fossiles. 0237 les avait mis dans les tables des Galeries et de la Grotte
-- Cristalline, ouvertes à tous : ils en sortent (si leur chance n'a pas été retouchée) et passent
-- dans un butin supplémentaire de ces zones, à la même chance (1,5 %). Même contenu que
-- seed/underground.ts. Idempotente.
UPDATE "loot_tables" t SET "entries" = (
  SELECT coalesce(jsonb_agg(e ORDER BY n), '[]'::jsonb)
  FROM jsonb_array_elements(t."entries") WITH ORDINALITY AS x(e, n)
  WHERE e <> v."entry"
)
FROM (VALUES
  ('butin-souterrains-galeries', '{"itemId":"sachet","chance":0.015,"min":1,"max":1}'::jsonb),
  ('butin-souterrains-grotte-cristalline', '{"itemId":"whipped-dream","chance":0.015,"min":1,"max":1}'::jsonb)
) AS v("table_id", "entry")
WHERE t."id" = v."table_id" AND t."entries" @> jsonb_build_array(v."entry");--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-galeries-kalos', 'Souterrains — Galeries (Kalos)', '[{"itemId":"sachet","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-grotte-kalos', 'Souterrains — Grotte Cristalline (Kalos)', '[{"itemId":"whipped-dream","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{underground,tiers}',
  (
    SELECT jsonb_agg(
      CASE
        WHEN t->>'id' = 'galeries' AND NOT coalesce(t->'extraLoot', '[]'::jsonb) @> '[{"id":"galeries-kalos"}]'::jsonb
          THEN jsonb_set(t, '{extraLoot}', coalesce(t->'extraLoot', '[]'::jsonb) || '[{"id":"galeries-kalos","lootTableId":"butin-souterrains-galeries-kalos","unlock":{"type":"regionUnlocked","regionId":"kalos"}}]'::jsonb)
        WHEN t->>'id' = 'grotte-cristalline' AND NOT coalesce(t->'extraLoot', '[]'::jsonb) @> '[{"id":"grotte-cristalline-kalos"}]'::jsonb
          THEN jsonb_set(t, '{extraLoot}', coalesce(t->'extraLoot', '[]'::jsonb) || '[{"id":"grotte-cristalline-kalos","lootTableId":"butin-souterrains-grotte-kalos","unlock":{"type":"regionUnlocked","regionId":"kalos"}}]'::jsonb)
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
  AND EXISTS (SELECT 1 FROM "regions" r WHERE r."content_version_id" = b."content_version_id" AND r."id" = 'kalos')
  AND jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND jsonb_array_length(b."data"->'underground'->'tiers') > 0;
