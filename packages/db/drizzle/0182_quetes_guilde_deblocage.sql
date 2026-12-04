-- Quêtes de guilde : chaque quête a sa condition de déblocage (« unlock », comme les lots des
-- coffres), à la place de l’onglet déduit de son objectif. Une quête n’est tirée que si 2 membres
-- actifs (vus ces 7 derniers jours ; tous les actifs s’ils sont moins nombreux) remplissent sa
-- condition.
-- Par défaut : aucune condition. La quête de donjons prend la condition de l’onglet des Donjons de
-- la même version (réglée peut-être dans l’admin ; à défaut un badge de Kalos, comme le seed). La
-- tâche « À faire » de 0180 (onglet déduit de l’objectif) est remplacée par celle-ci.
ALTER TABLE "guild_quests" ADD COLUMN "unlock" jsonb DEFAULT '{"type":"always"}'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "guild_quests" g
SET "unlock" = coalesce(
  (SELECT b."data"->'tabUnlocks'->'dungeons' FROM "balance_settings" b
   WHERE b."content_version_id" = g."content_version_id"),
  '{"type":"badgeCount","count":1,"regionId":"kalos"}'::jsonb
)
WHERE g."objective"->>'type' = 'dungeonsWon';--> statement-breakpoint
DELETE FROM "admin_tasks"
WHERE "title" = 'Quêtes de guilde selon l’avancée des membres' AND "done_at" IS NULL;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Quêtes de guilde : condition de déblocage', 'Chaque quête de guilde a sa condition de déblocage (Contenu → Guildes, « Débloquée quand ») ; seule la quête de donjons en a une après la mise à jour (celle de l’onglet des Donjons). Elle n’est tirée que si 2 membres actifs (vus ces 7 derniers jours ; tous les actifs s’ils sont moins nombreux, les inactifs ne comptent pas) la remplissent ; seuils : Équilibrage → Guildes. Les quêtes déjà tirées restent jusqu’à la fin de leur période : « Réinitialiser les quêtes de guilde » pour appliquer tout de suite. Surveiller que les petites guildes gardent assez de quêtes difficiles à tirer. Mise en production de Sinnoh et des souterrains.', NULL);
