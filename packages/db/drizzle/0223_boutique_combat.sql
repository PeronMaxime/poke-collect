-- Boutique de combat : ses premiers articles, payés en Points Combat (arènes). Patch et Pilule
-- Talent, Capsule d'Argent, les Aromates et les objets tenus à bonus sauf les Plaques d'Arceus
-- (objets d'Arceus seul, trouvés dans les Strates Originelles). Un article par objet (identifiant
-- « combat-<objet> »), sans limite d'achat, visible dès l'ouverture de la boutique de combat (avec
-- les arènes). Ils vont dans une catégorie « Combat », que le jeu montre dans l'onglet Combat (les
-- autres onglets ne listent que les articles en Poké Dollars). Ajouts sans écraser, dans toutes
-- les versions de contenu (publiées et brouillons), seulement si l'objet y existe ; un article
-- déjà créé dans l'admin sous le même identifiant est gardé. Même contenu que le seed.
INSERT INTO "shop_categories" ("content_version_id", "id", "name", "icon", "order")
SELECT v."id", 'combat', 'Combat', NULL, coalesce((SELECT max(c."order") + 1 FROM "shop_categories" c WHERE c."content_version_id" = v."id"), 0)
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "shop_entries" ("content_version_id", "id", "item_id", "category_id", "order", "price", "currency", "lot_size", "unlock", "locked_visibility", "purchase_limit", "available_from", "available_until", "enabled", "gift")
SELECT v."id", 'combat-' || a."item_id", a."item_id", 'combat', a."order", a."price", 'battlePoints', 1, '{"type":"always"}'::jsonb, 'locked', NULL, NULL, NULL, true, NULL
FROM "content_versions" v
CROSS JOIN (VALUES
  ('ability-patch', 0, 800),
  ('ability-capsule', 1, 200),
  ('bottle-cap', 2, 300),
  ('adamant-mint', 3, 150),
  ('bold-mint', 4, 150),
  ('brave-mint', 5, 150),
  ('calm-mint', 6, 150),
  ('careful-mint', 7, 150),
  ('gentle-mint', 8, 150),
  ('hasty-mint', 9, 150),
  ('impish-mint', 10, 150),
  ('jolly-mint', 11, 150),
  ('lax-mint', 12, 150),
  ('lonely-mint', 13, 150),
  ('mild-mint', 14, 150),
  ('modest-mint', 15, 150),
  ('naive-mint', 16, 150),
  ('naughty-mint', 17, 150),
  ('quiet-mint', 18, 150),
  ('rash-mint', 19, 150),
  ('relaxed-mint', 20, 150),
  ('sassy-mint', 21, 150),
  ('serious-mint', 22, 150),
  ('timid-mint', 23, 150),
  ('black-belt', 24, 40),
  ('black-glasses', 25, 40),
  ('charcoal', 26, 40),
  ('dragon-fang', 27, 40),
  ('expert-belt', 28, 40),
  ('fairy-feather', 29, 40),
  ('hard-stone', 30, 40),
  ('leftovers', 31, 40),
  ('magnet', 32, 40),
  ('miracle-seed', 33, 40),
  ('muscle-band', 34, 40),
  ('mystic-water', 35, 40),
  ('never-melt-ice', 36, 40),
  ('poison-barb', 37, 40),
  ('quick-claw', 38, 40),
  ('scope-lens', 39, 40),
  ('sharp-beak', 40, 40),
  ('silk-scarf', 41, 40),
  ('silver-powder', 42, 40),
  ('soft-sand', 43, 40),
  ('spell-tag', 44, 40),
  ('twisted-spoon', 45, 40),
  ('wise-glasses', 46, 40),
  ('amulet-coin', 47, 120),
  ('lucky-egg', 48, 120),
  ('metal-coat', 49, 120),
  ('soothe-bell', 50, 120)
) AS a("item_id", "order", "price")
WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = a."item_id")
  AND EXISTS (SELECT 1 FROM "shop_categories" c WHERE c."content_version_id" = v."id" AND c."id" = 'combat')
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Page « À faire » : la boutique de combat n'est plus vide ; ses prix restent à surveiller.
UPDATE "admin_tasks" SET "done_at" = now(), "updated_at" = now()
WHERE "title" = 'Arènes : objets de la boutique de combat' AND "done_at" IS NULL;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Arènes : prix de la boutique de combat', 'Premiers articles en Points Combat (Contenu → Boutique, catégorie Combat) : objets tenus 40 PC (épiques 120), Aromates 150, Pilule Talent 200, Capsule d’Argent 300, Patch Talent 800. Une victoire rapporte environ 20 PC à renommée égale : surveiller les achats et les soldes de PC après quelques jours. Mise en production des arènes.', NULL);
