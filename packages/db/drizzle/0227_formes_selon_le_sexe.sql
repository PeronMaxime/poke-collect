-- Formes selon le sexe (demande du 17 décembre) : le contenu qui va avec la nouvelle règle.
-- 1. Tritosor, Haydaim et Moyade ne se rencontrent plus en expédition (toutes formes) : on les
--    obtient en faisant évoluer Sancoki, Vivaldaim et Viskuse. Seulement le contenu publié et le
--    brouillon ; une zone n'est jamais vidée. Idempotente.
WITH removed (species_id) AS (VALUES (423), (586), (593)),
kept AS (
  SELECT z.id, z.content_version_id,
    COALESCE(jsonb_agg(e ORDER BY ord) FILTER (WHERE r.species_id IS NULL), '[]'::jsonb) AS encounters,
    COUNT(r.species_id) AS removed
  FROM "zones" z
  JOIN "content_versions" v ON v.id = z.content_version_id AND v.status IN ('published', 'draft')
  CROSS JOIN LATERAL jsonb_array_elements(z.encounters) WITH ORDINALITY AS t(e, ord)
  LEFT JOIN removed r ON r.species_id = (e->>'speciesId')::int
  GROUP BY z.id, z.content_version_id
)
UPDATE "zones" z
SET "encounters" = k.encounters
FROM kept k
WHERE z.id = k.id
  AND z.content_version_id = k.content_version_id
  AND k.removed > 0
  AND jsonb_array_length(k.encounters) > 0;--> statement-breakpoint
-- 2. Paragruel (902, forme mâle et Femelle 10248) sort de la collection de Bargantua : il n'évolue
--    pas de Bargantua dans le jeu. Nom et description ne changent que s'ils sont ceux du seed.
UPDATE "collections" c
SET "species_ids" = COALESCE(
      (SELECT jsonb_agg(e) FROM jsonb_array_elements(c.species_ids) e WHERE e <> '902'::jsonb),
      '[]'::jsonb),
    "form_ids" = COALESCE(
      (SELECT jsonb_agg(e) FROM jsonb_array_elements(c.form_ids) e WHERE e <> '10248'::jsonb),
      '[]'::jsonb),
    "name" = CASE WHEN c.name = 'Formes de Bargantua et Paragruel' THEN 'Formes de Bargantua' ELSE c.name END,
    "description" = CASE
      WHEN c.description = '5 formes à capturer, formes par défaut comprises.'
        THEN '3 formes à capturer, forme par défaut comprise.'
      ELSE c.description END
FROM "content_versions" v
WHERE v.id = c.content_version_id
  AND v.status IN ('published', 'draft')
  AND c.id = 'formes-bargantua'
  AND (c.species_ids @> '[902]'::jsonb OR c.form_ids @> '[10248]'::jsonb);--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Formes et évolutions selon le sexe', 'Mise en production de la migration 0227 : Cheniti femelle évolue en Cheniselle de sa cape, mâle en Papilord ; Viskuse et Moyade prennent la forme de leur sexe (capture, éclosion, évolution) ; même règle pour Apitrini, Kirlia et Stalgamin (sexe exigé par PokéAPI). Vérifier dans l’admin que Tritosor, Haydaim et Moyade ne sont plus dans aucune zone (Contenu → Zones) et que la collection « Formes de Bargantua » ne compte plus Paragruel. Les Viskuse et Moyade déjà capturés gardent leur forme.', NULL);
