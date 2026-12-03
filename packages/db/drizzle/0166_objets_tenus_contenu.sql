-- Objets tenus à bonus : les 25 nouveaux objets (un par type sans les encens, Vive Griffe,
-- Lentilscope, Bandeau Muscle, Lunettes Sages, Ceinture Pro, Œuf Chance, Pièce Rune, Grelot Zen), la
-- Peau Métal devenue aussi l'objet de type Acier, leur place dans les Profondeurs des souterrains et
-- les coûts d'amélioration (balance.heldItems), dans chaque version de contenu. Même contenu que le
-- seed (packages/content/src/seed/held-items.ts). Ajouts sans écraser : un objet déjà là, une Peau
-- Métal déjà modifiée dans l'admin, un objet déjà dans la table ou des coûts déjà réglés ne changent
-- pas. Suivi dans « À faire ».
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
SELECT v."id", i."id", i."name", i."description", NULL, i."category", i."rarity", i."sell_price", i."effects"
FROM "content_versions" v
CROSS JOIN (VALUES
  ('silver-powder', 'Poudre Argentée', 'Objet à tenir. De la poudre d’argent brillante qui augmente la puissance des capacités de type Insecte.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"bug","percent":20}]'::jsonb),
  ('soft-sand', 'Sable Doux', 'Objet à tenir. Du sable fin et soyeux qui augmente la puissance des capacités de type Sol.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"ground","percent":20}]'::jsonb),
  ('hard-stone', 'Pierre Dure', 'Objet à tenir. Une pierre incassable qui augmente la puissance des capacités de type Roche.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"rock","percent":20}]'::jsonb),
  ('miracle-seed', 'Graine Miracle', 'Objet à tenir. Une graine remplie de vie qui augmente la puissance des capacités de type Plante.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"grass","percent":20}]'::jsonb),
  ('black-glasses', 'Lunettes Noires', 'Objet à tenir. Une paire de lunettes à l’aspect louche qui augmente la puissance des capacités de type Ténèbres.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"dark","percent":20}]'::jsonb),
  ('black-belt', 'Ceinture Noire', 'Objet à tenir. Une ceinture d’art martial qui augmente la puissance des capacités de type Combat.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"fighting","percent":20}]'::jsonb),
  ('magnet', 'Aimant', 'Objet à tenir. Un aimant puissant qui augmente la puissance des capacités de type Électrik.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"electric","percent":20}]'::jsonb),
  ('mystic-water', 'Eau Mystique', 'Objet à tenir. Une gemme en forme de goutte d’eau qui augmente la puissance des capacités de type Eau.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"water","percent":20}]'::jsonb),
  ('sharp-beak', 'Bec Pointu', 'Objet à tenir. Un bec long et pointu qui augmente la puissance des capacités de type Vol.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"flying","percent":20}]'::jsonb),
  ('poison-barb', 'Pic Venin', 'Objet à tenir. Un petit pic empoisonné qui augmente la puissance des capacités de type Poison.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"poison","percent":20}]'::jsonb),
  ('never-melt-ice', 'Glace Éternelle', 'Objet à tenir. Un morceau de glace qui réfléchit la chaleur et augmente la puissance des capacités de type Glace.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"ice","percent":20}]'::jsonb),
  ('spell-tag', 'Rune Sort', 'Objet à tenir. Un talisman sinistre et étrange qui augmente la puissance des capacités de type Spectre.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"ghost","percent":20}]'::jsonb),
  ('twisted-spoon', 'Cuillère Tordue', 'Objet à tenir. Une cuillère contenant un pouvoir télékinétique qui augmente la puissance des capacités de type Psy.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"psychic","percent":20}]'::jsonb),
  ('charcoal', 'Charbon', 'Objet à tenir. Un combustible qui augmente la puissance des capacités de type Feu.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"fire","percent":20}]'::jsonb),
  ('dragon-fang', 'Croc Dragon', 'Objet à tenir. Un croc dur et pointu qui augmente la puissance des capacités de type Dragon.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"dragon","percent":20}]'::jsonb),
  ('silk-scarf', 'Mouchoir Soie', 'Objet à tenir. Un mouchoir somptueux qui augmente la puissance des capacités de type Normal.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"normal","percent":20}]'::jsonb),
  ('fairy-feather', 'Plume Enchantée', 'Objet à tenir. Cette plume augmente la puissance des capacités de type Fée. Elle brille d’une pâle lueur lorsqu’on l’expose à la lumière.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"typeDamage","attackType":"fairy","percent":20}]'::jsonb),
  ('quick-claw', 'Vive Griffe', 'Objet à tenir. Une griffe légère mais tranchante qui augmente la Vitesse du porteur en combat.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"speed","percent":20}]'::jsonb),
  ('scope-lens', 'Lentilscope', 'Objet à tenir. Une lentille qui augmente le taux de critiques du porteur.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"critChance","percent":20}]'::jsonb),
  ('muscle-band', 'Bandeau Muscle', 'Objet à tenir. Un bandeau qui augmente la puissance des capacités physiques.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"physicalDamage","percent":20}]'::jsonb),
  ('wise-glasses', 'Lunettes Sages', 'Objet à tenir. Une paire de lunettes épaisses qui augmente la puissance des capacités spéciales.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"specialDamage","percent":20}]'::jsonb),
  ('expert-belt', 'Ceinture Pro', 'Objet à tenir. Une ceinture usée qui augmente la puissance des capacités super efficaces.', 'heldItem', 'rare', 1000, '[{"type":"heldBonus","bonus":"superEffectiveDamage","percent":20}]'::jsonb),
  ('lucky-egg', 'Œuf Chance', 'Objet à tenir. Un œuf rempli de joie qui augmente l’expérience gagnée par le porteur.', 'heldItem', 'epic', 3000, '[{"type":"heldBonus","bonus":"xp","percent":50}]'::jsonb),
  ('amulet-coin', 'Pièce Rune', 'Objet à tenir. Augmente l’argent gagné en combat si le porteur est dans l’équipe.', 'heldItem', 'epic', 3000, '[{"type":"heldBonus","bonus":"money","percent":50}]'::jsonb),
  ('soothe-bell', 'Grelot Zen', 'Objet à tenir. Un grelot dont le carillon calme le porteur et multiplie ses gains de bonheur.', 'heldItem', 'epic', 3000, '[{"type":"heldBonus","bonus":"happiness","percent":200}]'::jsonb)
) AS i("id", "name", "description", "category", "rarity", "sell_price", "effects")
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "items" SET "category" = 'heldItem'
WHERE "id" = 'metal-coat' AND "category" = 'evolution';--> statement-breakpoint
UPDATE "items" SET "effects" = "effects" || '[{"type":"heldBonus","bonus":"typeDamage","attackType":"steel","percent":20}]'::jsonb
WHERE "id" = 'metal-coat'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'type' = 'heldBonus');--> statement-breakpoint
UPDATE "loot_tables" t SET "entries" = t."entries" || coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"silver-powder","chance":0.02,"min":1,"max":1},{"itemId":"soft-sand","chance":0.02,"min":1,"max":1},{"itemId":"hard-stone","chance":0.02,"min":1,"max":1},{"itemId":"miracle-seed","chance":0.02,"min":1,"max":1},{"itemId":"black-glasses","chance":0.02,"min":1,"max":1},{"itemId":"black-belt","chance":0.02,"min":1,"max":1},{"itemId":"magnet","chance":0.02,"min":1,"max":1},{"itemId":"mystic-water","chance":0.02,"min":1,"max":1},{"itemId":"sharp-beak","chance":0.02,"min":1,"max":1},{"itemId":"poison-barb","chance":0.02,"min":1,"max":1},{"itemId":"never-melt-ice","chance":0.02,"min":1,"max":1},{"itemId":"spell-tag","chance":0.02,"min":1,"max":1},{"itemId":"twisted-spoon","chance":0.02,"min":1,"max":1},{"itemId":"charcoal","chance":0.02,"min":1,"max":1},{"itemId":"dragon-fang","chance":0.02,"min":1,"max":1},{"itemId":"silk-scarf","chance":0.02,"min":1,"max":1},{"itemId":"fairy-feather","chance":0.02,"min":1,"max":1},{"itemId":"metal-coat","chance":0.02,"min":1,"max":1},{"itemId":"quick-claw","chance":0.02,"min":1,"max":1},{"itemId":"scope-lens","chance":0.02,"min":1,"max":1},{"itemId":"muscle-band","chance":0.02,"min":1,"max":1},{"itemId":"wise-glasses","chance":0.02,"min":1,"max":1},{"itemId":"expert-belt","chance":0.02,"min":1,"max":1},{"itemId":"lucky-egg","chance":0.02,"min":1,"max":1},{"itemId":"amulet-coin","chance":0.02,"min":1,"max":1},{"itemId":"soothe-bell","chance":0.02,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = t."content_version_id" AND i."id" = e.value->>'itemId')
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(t."entries") AS o WHERE o.value->>'itemId' = e.value->>'itemId')
), '[]'::jsonb)
WHERE t."id" = 'butin-souterrains-profondeurs';--> statement-breakpoint
UPDATE "balance_settings" SET "data" = jsonb_set("data", '{heldItems}', '{"upgradeCosts":[2,4,5,8]}'::jsonb)
WHERE NOT ("data" ? 'heldItems');--> statement-breakpoint
UPDATE "admin_tasks" SET "done_at" = now()
WHERE "title" = 'Souterrains : objets du palier « Profondeurs »' AND "done_at" IS NULL;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage des objets tenus', 'Mise en production des objets tenus. Réglages de départ : 26 objets dans les Profondeurs des souterrains (de 2 h à 10 h de fouille), 2 % chacun par coup de pioche, soit environ 12 objets par fouille complète de 3 Pokémon (24 coups dans la zone). Cinq niveaux : améliorations à 2, 4, 5 puis 8 exemplaires (20 en tout pour le niveau 5). Surveiller si les niveaux maximaux arrivent trop vite ou trop lentement (Admin → Équilibrage → Objets tenus, table de butin « Souterrains — Profondeurs »).', NULL);
