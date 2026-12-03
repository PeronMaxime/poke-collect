-- Page « À faire » : les suites de l’ajout des souterrains (migrations 0159-0160, mise en production
-- des souterrains). La tâche de 0158 sur les objets d’évolution de Sinnoh est close : ils se
-- trouvent désormais dans les souterrains.
UPDATE "admin_tasks" SET "done_at" = now()
WHERE "title" = 'Sinnoh : objets d’évolution à rendre obtenables' AND "done_at" IS NULL;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Souterrains : paliers de galeries à régler', 'Une seule galerie au départ (Progression → Bâtiments → Galeries des souterrains, aucun palier posé). Ajouter les galeries suivantes (par exemple au fil des badges de Sinnoh) quand l’équilibrage sera connu.', NULL),
('watch', 'Équilibrage des souterrains', 'Réglages de départ : 1 coup de pioche par Pokémon Sol et par heure, 1 à 24 h, 3 Pokémon par galerie. Chances par coup : pierres courantes 2 % (dès 1 h), pierres rares 1,5 % (dès 4 h), objets tenus 0,6 % (dès 8 h). Surveiller si les objets tenus sont trop rares ou les pierres trop faciles (Admin → Souterrains et tables de butin « Souterrains — … »).', NULL),
('watch', 'Pierre Ovale toujours introuvable', 'Exclue des souterrains comme des zones, pour garder Leveinard au Parc Safari. Si Leveinard devient obtenable autrement, l’ajouter au palier « Profondeurs ».', NULL);
