-- Souterrains : toutes les pierres d'évolution du palier « Profondeurs » passent dans celui des
-- « Galeries » (dès 1 h de fouille), avec leurs réglages (chance, quantités). Les Profondeurs
-- gardent leurs autres objets et accueilleront de nouveaux objets. Dans chaque version de contenu ;
-- une pierre déjà présente dans les Galeries n'est pas ajoutée en double. Rien d'autre ne change
-- dans ces tables (réglages de l'admin conservés). Les tâches « À faire » des souterrains qui
-- décrivaient l'ancien rangement sont corrigées si elles n'ont pas été retouchées.
UPDATE "loot_tables" g
SET "entries" = g."entries" || coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM "loot_tables" p, jsonb_array_elements(p."entries") WITH ORDINALITY AS e
  WHERE p."content_version_id" = g."content_version_id"
    AND p."id" = 'butin-souterrains-profondeurs'
    AND e.value->>'itemId' LIKE '%-stone'
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(g."entries") AS ge
      WHERE ge.value->>'itemId' = e.value->>'itemId'
    )
), '[]'::jsonb)
WHERE g."id" = 'butin-souterrains-galeries';--> statement-breakpoint
UPDATE "loot_tables" p
SET "entries" = coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements(p."entries") WITH ORDINALITY AS e
  WHERE NOT (e.value->>'itemId' LIKE '%-stone')
), '[]'::jsonb)
WHERE p."id" = 'butin-souterrains-profondeurs'
  AND EXISTS (
    SELECT 1 FROM "loot_tables" g
    WHERE g."content_version_id" = p."content_version_id" AND g."id" = 'butin-souterrains-galeries'
  );--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = 'Réglages de départ : 1 coup de pioche par Pokémon Sol et par heure, 1 à 24 h, 3 Pokémon par galerie. Chances par coup : pierres courantes 2 % et pierres rares 1,5 % (toutes dès 1 h, palier « Galeries »), objets tenus 0,6 % (dès 8 h). Le palier « Profondeurs » (dès 4 h) est vide, en attente de nouveaux objets. Surveiller si les objets tenus sont trop rares ou les pierres trop faciles (Admin → Souterrains et tables de butin « Souterrains — … »).'
WHERE "title" = 'Équilibrage des souterrains'
  AND "details" = 'Réglages de départ : 1 coup de pioche par Pokémon Sol et par heure, 1 à 24 h, 3 Pokémon par galerie. Chances par coup : pierres courantes 2 % (dès 1 h), pierres rares 1,5 % (dès 4 h), objets tenus 0,6 % (dès 8 h). Surveiller si les objets tenus sont trop rares ou les pierres trop faciles (Admin → Souterrains et tables de butin « Souterrains — … »).';--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = 'Exclue des souterrains comme des zones, pour garder Leveinard au Parc Safari. Si Leveinard devient obtenable autrement, l’ajouter au palier « Galeries », avec les autres pierres.'
WHERE "title" = 'Pierre Ovale toujours introuvable'
  AND "details" = 'Exclue des souterrains comme des zones, pour garder Leveinard au Parc Safari. Si Leveinard devient obtenable autrement, l’ajouter au palier « Profondeurs ».';--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Souterrains : objets du palier « Profondeurs »', 'Les pierres rares sont passées dans les Galeries (0162) : le palier « Profondeurs » (dès 4 h de fouille) ne donne plus rien. Y ajouter les nouveaux objets prévus (table de butin « Souterrains — Profondeurs »).', NULL);
