-- Musée : les objets de forme (Orbe Rouge, Météorite…) ne s'obtiennent qu'une fois, en récompense
-- de leur quête ; les exposer en priverait le joueur pour toujours. La page « Objets de forme » est
-- retirée des pages du Musée (versions publiées et brouillons), les autres pages et leurs réglages
-- restent tels quels.
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{museum,pages}',
  COALESCE(
    (
      SELECT jsonb_agg(p.value ORDER BY p.ord)
      FROM jsonb_array_elements("data"->'museum'->'pages') WITH ORDINALITY AS p(value, ord)
      WHERE p.value->>'category' <> 'formItem'
    ),
    '[]'::jsonb
  )
)
WHERE jsonb_typeof("data"->'museum'->'pages') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements("data"->'museum'->'pages') AS p(value)
    WHERE p.value->>'category' = 'formItem'
  );--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = replace("details", ', Objets de forme,', ',')
WHERE "title" = 'Le Musée ouvre' AND "details" LIKE '%, Objets de forme,%';
