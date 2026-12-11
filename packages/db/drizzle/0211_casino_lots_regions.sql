-- Casino : trois nouveaux lots Pokémon (N. 5), au prix actuel du lot Porygon (1 000 jetons à
-- défaut), chacun proposé une fois sa région débloquée : Qulbutoké (Johto), Kecleon (Hoenn),
-- Motisma (Sinnoh). Ajoutés à la fin des lots, sauf s'ils existent déjà (versions publiées et
-- brouillons) ; les autres lots ne changent pas.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{casino,prizes}',
  b."data"->'casino'->'prizes' || coalesce((
    SELECT jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'reward', jsonb_build_object('type', 'pokemon', 'speciesId', n.species_id, 'level', 5),
        'coins', coalesce((
          SELECT (p->>'coins')::int
          FROM jsonb_array_elements(b."data"->'casino'->'prizes') AS p
          WHERE p->>'id' = 'porygon'
        ), 1000),
        'unlock', jsonb_build_object('type', 'regionUnlocked', 'regionId', n.region_id)
      )
      ORDER BY n.ord
    )
    FROM (VALUES
      (1, 'wobbuffet', 202, 'johto'),
      (2, 'kecleon', 352, 'hoenn'),
      (3, 'rotom', 479, 'sinnoh')
    ) AS n(ord, id, species_id, region_id)
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(b."data"->'casino'->'prizes') AS p WHERE p->>'id' = n.id
    )
  ), '[]'::jsonb)
)
WHERE jsonb_typeof(b."data"->'casino'->'prizes') = 'array';
