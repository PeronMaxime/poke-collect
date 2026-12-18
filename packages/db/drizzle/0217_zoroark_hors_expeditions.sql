-- Zoroark ne se rencontre plus en expédition, comme Zorua (lot du casino depuis 0216) : on ne
-- l'obtient qu'en faisant évoluer un Zorua du casino. Retiré de toutes les zones (Forêt des
-- Illusions), versions publiées et brouillons ; une zone n'est jamais vidée. Description de la
-- Forêt des Illusions mise à jour si l'admin n'y a pas touché. Idempotente.
WITH kept AS (
  SELECT z.id, z.content_version_id,
    COALESCE(jsonb_agg(e ORDER BY ord) FILTER (WHERE (e->>'speciesId')::int <> 571), '[]'::jsonb) AS encounters,
    COUNT(*) FILTER (WHERE (e->>'speciesId')::int = 571) AS removed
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
UPDATE "zones" SET "description" = 'Une forêt au bout de la Route 16, où les promeneurs entendent des voix et croisent des gens qui n’existent pas. On dit que des Pokémon y prennent l’apparence des visiteurs pour les égarer.'
WHERE "id" = 'foret-des-illusions' AND "description" IN (
  'Une forêt au bout de la Route 16, où les promeneurs entendent des voix et croisent des gens qui n’existent pas. Des Zoroark s’y amusent à tromper les visiteurs.',
  'Une forêt au bout de la Route 16, où les promeneurs entendent des voix et croisent des gens qui n’existent pas. Des Zorua s’y amusent à tromper les visiteurs.'
);
