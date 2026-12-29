-- Déclic Tactique (Exagide) : change de posture en combat (Assaut après une attaque reçue, Parade
-- après une attaque lancée) au lieu des +10 % de dégâts posés par 0233. Un réglage fait depuis dans
-- l'admin est gardé, l'effet de posture s'y ajoute : sans lui, Exagide ne changerait plus de forme.
-- Idempotente.
UPDATE "abilities" SET "effects" = '[{"type":"stanceChange","conditions":[]}]'::jsonb
WHERE "id" = 'stance-change'
  AND "effects" = '[{"type":"modifier","param":"damageDealt","value":10,"scope":"self","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"stanceChange","conditions":[]}]'::jsonb
WHERE "id" = 'stance-change'
  AND NOT "effects" @> '[{"type":"stanceChange"}]'::jsonb;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage d’Exagide (Déclic Tactique)', 'Mise en production de Kalos : avec son talent, Exagide frappe en Forme Assaut (140 d’Attaque) dès qu’il a reçu une attaque et encaisse la suivante en Forme Parade (140 de Défense). Les adversaires en profitent aussi. Surveiller les retours sur les dresseurs et les boss de quête de Kalos qui en ont un, et sur les Exagide des arènes.', NULL);
