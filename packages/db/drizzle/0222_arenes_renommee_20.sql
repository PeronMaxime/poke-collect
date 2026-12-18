-- Arènes : 20 points de renommée en jeu par combat (10 à renommée égale) au lieu de 32. Seuls les
-- contenus qui ont enregistré la valeur par défaut d'avant changent ; les autres prennent la
-- nouvelle valeur par défaut (balance.arenas absent) ou gardent un réglage fait dans l'admin.
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{arenas,renownK}', '20'::jsonb)
WHERE ("data"->'arenas'->>'renownK')::int = 32;--> statement-breakpoint
-- Tâche « À faire » des arènes : la valeur citée suit.
UPDATE "admin_tasks"
SET "details" = replace("details", '32 points en jeu par combat', '20 points en jeu par combat, soit 10 à renommée égale')
WHERE "title" = 'Arènes : équilibrage des renommées et des Points Combat';
