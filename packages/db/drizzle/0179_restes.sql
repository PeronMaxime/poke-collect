-- Restes : objet tenu qui rend au porteur actif 1/16 de ses PV max (6,25 %) toutes les 5 secondes
-- d'un combat en temps réel au niveau maximal (une part égale par niveau), dans chaque version de
-- contenu, et sa place dans les Profondeurs des souterrains (2 % par coup de pioche, comme les
-- autres objets tenus). Même contenu que le seed (packages/content/src/seed/held-items.ts). Ajouts
-- sans écraser : un objet déjà là ou déjà dans la table ne change pas. Suivi dans « À faire ».
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
SELECT v."id", 'leftovers', 'Restes', 'Objet à tenir. Le porteur récupère régulièrement quelques PV en combat.', NULL, 'heldItem', 'rare', 1000,
  '[{"type":"heldBonus","bonus":"hpRegen","percent":6.25,"intervalSeconds":5}]'::jsonb
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "loot_tables" t SET "entries" = t."entries" || '[{"itemId":"leftovers","chance":0.02,"min":1,"max":1}]'::jsonb
WHERE t."id" = 'butin-souterrains-profondeurs'
  AND EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = t."content_version_id" AND i."id" = 'leftovers')
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(t."entries") AS o WHERE o.value->>'itemId' = 'leftovers');--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage des Restes', 'Mise en production des Restes (objet tenu). Réglages de départ : 1/16 des PV max (6,25 %) toutes les 5 secondes de combat au niveau 5, soit 1,25 % au niveau 1 ; 2 % par coup de pioche dans les Profondeurs des souterrains. Surveiller si les combats longs (légendaires, Conseil 4) deviennent trop faciles avec des Restes au niveau maximal (Admin → Objets → Restes, table de butin « Souterrains — Profondeurs »).', NULL);
