-- Arènes des joueurs : onglet débloqué avec Unys (comme la région). Seuls les contenus qui n'ont
-- pas encore de condition pour cet onglet la reçoivent : un réglage fait dans l'admin est gardé
-- (versions publiées et brouillons). Les réglages des arènes (balance.arenas) prennent leurs
-- valeurs par défaut tant qu'ils ne sont pas enregistrés dans l'admin.
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{tabUnlocks}',
  coalesce("data"->'tabUnlocks', '{}'::jsonb) || '{"arenas":{"type":"regionUnlocked","regionId":"unys"}}'::jsonb
)
WHERE "data"->'tabUnlocks'->'arenas' IS NULL;--> statement-breakpoint
-- Page « À faire » : les suites de l’ajout des arènes des joueurs.
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Arènes : objets de la boutique de combat', 'L’onglet « Boutique de combat » est vide : ajouter des articles dans Contenu → Boutique avec la monnaie « Points Combat ». Mise en production des arènes.', NULL),
('watch', 'Arènes : équilibrage des renommées et des Points Combat', 'Réglages dans Équilibrage → Arènes (renommée de départ 1 000, 32 points en jeu par combat, 20 PC par victoire à renommée égale, 30 min entre deux combats, 24 h avant de redéfier la même arène). Surveiller les classements de renommée et les gains de PC une fois la boutique de combat remplie. Mise en production des arènes.', NULL);
