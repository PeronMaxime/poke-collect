-- Musée : la collection « Artefacts » (dépôt d'artefacts) devient la page « Artefacts » du Musée.
-- Les dépôts déjà faits (item_deposits) restent et comptent au Musée ; la collection, vide sans
-- ses objets, disparaît avec ses récompenses réclamées (son bonus est remplacé par celui de la page).
DELETE FROM "collections"
WHERE "id" = 'artefacts' AND "species_ids" = '[]'::jsonb AND "form_ids" = '[]'::jsonb;--> statement-breakpoint
DELETE FROM "reward_claims" WHERE "kind" = 'collection' AND "reward_id" = 'artefacts';--> statement-breakpoint
UPDATE "items"
SET "description" = replace("description", 'à vendre ou à déposer dans sa collection.', 'à vendre ou à exposer au Musée.')
WHERE "category" = 'artifact' AND "description" LIKE '%à vendre ou à déposer dans sa collection.%';--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Le Musée ouvre', 'Mise en production du Musée (migrations 0192-0193) : onglet « Musée » dans la section Collection, une page par catégorie d’objets où l’on dépose un exemplaire de chaque objet obtenable, +2 % d’argent gagné en combat par page remplie. La collection « Artefacts » est devenue la page « Artefacts » du Musée (dépôts gardés, collection retirée). Régler les pages et leur bonus dans l’admin (Réglages du jeu → Musée) (au départ : Balls, Baies, Évolution, Objets rares, Fossiles, Méga-Gemmes, Objets de forme, Objets tenus, Artefacts) et vérifier qu’aucune page n’est signalée sans objet obtenable dans le tableau de bord. Les anciens liens #museum (notifications du Laboratoire déjà reçues) mènent désormais au Musée.', NULL);
