-- Quêtes de guilde alignées sur les fonctions : la quête d’œufs éclos prend la condition de
-- l’onglet de la Pension de la même version (réglée peut-être dans l’admin ; à défaut 2 badges de
-- Kanto, comme le seed), si elle n’a pas encore de condition (un réglage de l’admin est gardé). Le
-- contrôle de cohérence alerte désormais quand la condition d’une quête diffère de celle de
-- l’onglet de son objectif.
UPDATE "guild_quests" g
SET "unlock" = coalesce(
  (SELECT b."data"->'tabUnlocks'->'daycare' FROM "balance_settings" b
   WHERE b."content_version_id" = g."content_version_id"),
  '{"type":"badgeCount","count":2,"regionId":"kanto"}'::jsonb
)
WHERE g."objective"->>'type' = 'eggsHatched' AND g."unlock" = '{"type":"always"}'::jsonb;--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = replace("details",
  'seule la quête de donjons en a une après la mise à jour (celle de l’onglet des Donjons).',
  'après la mise à jour, la quête de donjons a celle de l’onglet des Donjons et la quête d’œufs celle de la Pension. Le contrôle de cohérence alerte si la condition d’une quête diffère de celle de l’onglet de son objectif.'),
  "updated_at" = now()
WHERE "title" = 'Quêtes de guilde : condition de déblocage' AND "done_at" IS NULL;
