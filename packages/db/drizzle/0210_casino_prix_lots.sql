-- Casino : Porygon passe à 1 000 jetons, les autres lots coûtent le double de leur prix actuel
-- (réglé dans l'admin compris). L'ordre des lots est gardé (versions publiées et brouillons).
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{casino,prizes}',
  (
    SELECT coalesce(jsonb_agg(
      CASE
        WHEN p->>'id' = 'porygon' THEN jsonb_set(p, '{coins}', '1000'::jsonb)
        ELSE jsonb_set(p, '{coins}', to_jsonb(least((p->>'coins')::int * 2, 1000000)))
      END
      ORDER BY i
    ), '[]'::jsonb)
    FROM jsonb_array_elements("data"->'casino'->'prizes') WITH ORDINALITY AS t(p, i)
  )
)
WHERE jsonb_typeof("data"->'casino'->'prizes') = 'array';
