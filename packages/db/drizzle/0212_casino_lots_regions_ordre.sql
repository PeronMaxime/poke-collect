-- Casino : les lots Qulbutoké, Kecleon et Motisma (0211) sont rangés juste après Porygon, dans
-- cet ordre (versions publiées et brouillons). Rien ne change sans Porygon ; l'ordre des autres
-- lots est gardé.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{casino,prizes}',
  (
    WITH old AS (
      SELECT p, i::numeric AS pos
      FROM jsonb_array_elements(b."data"->'casino'->'prizes') WITH ORDINALITY AS t(p, i)
    ),
    anchor AS (SELECT pos FROM old WHERE p->>'id' = 'porygon')
    SELECT jsonb_agg(
      old.p ORDER BY CASE old.p->>'id'
        WHEN 'wobbuffet' THEN anchor.pos + 0.1
        WHEN 'kecleon' THEN anchor.pos + 0.2
        WHEN 'rotom' THEN anchor.pos + 0.3
        ELSE old.pos
      END
    )
    FROM old, anchor
  )
)
WHERE "data"->'casino'->'prizes' @> '[{"id": "porygon"}]'::jsonb;
