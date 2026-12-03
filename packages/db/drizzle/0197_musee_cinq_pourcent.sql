-- Musée : une page remplie donne +5 % d'argent gagné en combat au lieu de +2 %. Seules les pages
-- restées à l'ancien bonus par défaut (2) passent à 5 ; un bonus réglé autrement dans l'admin est
-- gardé (versions publiées et brouillons).
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{museum,pages}',
  (
    SELECT jsonb_agg(
      CASE
        WHEN (p.value->>'moneyPercent')::numeric = 2 THEN jsonb_set(p.value, '{moneyPercent}', '5'::jsonb)
        ELSE p.value
      END
      ORDER BY p.ord
    )
    FROM jsonb_array_elements("data"->'museum'->'pages') WITH ORDINALITY AS p(value, ord)
  )
)
WHERE jsonb_typeof("data"->'museum'->'pages') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements("data"->'museum'->'pages') AS p(value)
    WHERE (p.value->>'moneyPercent')::numeric = 2
  );--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = replace("details", '+2 % d’argent gagné en combat par page remplie', '+5 % d’argent gagné en combat par page remplie')
WHERE "title" = 'Le Musée ouvre';
