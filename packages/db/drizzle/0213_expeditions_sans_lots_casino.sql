-- Expéditions : Porygon, Qulbutoké, Kecleon et Motisma, lots du casino, ne se rencontrent plus en
-- expédition (Sylphe SARL, Antre Noir, Routes 117-118, Routes 119-120, Parc Safari de Hoenn, Vieux
-- Château) : on ne les obtient qu'au casino. Toutes les formes (aucune rencontre spéciale ne les concerne).
-- Seulement le contenu publié et le brouillon ; une zone n'est jamais vidée. Idempotente.
WITH kept AS (
  SELECT z.id, z.content_version_id,
    COALESCE(jsonb_agg(e ORDER BY ord) FILTER (
      WHERE (e->>'speciesId')::int NOT IN (137, 202, 352, 479)
    ), '[]'::jsonb) AS encounters,
    COUNT(*) FILTER (WHERE (e->>'speciesId')::int IN (137, 202, 352, 479)) AS removed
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
  AND jsonb_array_length(k.encounters) > 0;
--> statement-breakpoint
-- Affinités recalculées (super efficaces sur le type le plus présent) là où le retrait change le
-- type dominant : le Parc Safari de Hoenn perd Qulbutoké, le Normal y passe devant le Psy. Seulement
-- si l'affinité n'a pas été réglée autrement dans l'admin.
UPDATE "zones" z
SET "affinity_types" = '["fighting"]'::jsonb
FROM "content_versions" v
WHERE z.id = 'parc-safari-hoenn'
  AND v.id = z.content_version_id
  AND v.status IN ('published', 'draft')
  AND z.affinity_types = '["bug","ghost","dark"]'::jsonb;
--> statement-breakpoint
-- Page « À faire » : la suite de cette mise en production.
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Casino : lots retirés des expéditions', 'Porygon, Qulbutoké, Kecleon et Motisma ne se rencontrent plus en expédition, seulement au casino (migration 0213). Vérifier dans Contenu → Zones que les six zones touchées (Sylphe SARL, Antre Noir, Routes 117-118 et 119-120, Parc Safari de Hoenn, Vieux Château) gardent assez de rencontres, et l’affinité du Parc Safari de Hoenn (Combat). La quête « Les appareils de Motisma » demande désormais un Motisma du casino.', NULL);
