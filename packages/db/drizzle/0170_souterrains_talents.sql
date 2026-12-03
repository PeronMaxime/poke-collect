-- Talents des souterrains, dans chaque version de contenu : un effet s'ajoute à côté de ceux du
-- talent (rien n'est remplacé ni retiré), seulement s'il n'y a pas déjà un effet de ce paramètre.
-- Piège Sable : cadence de fouille +33 % (lui) ; Voile Sable : +10 % (lui). Ruée Sable : descente
-- +50 % (équipe) ; Force Sable : +10 % (équipe). Roc Solide : fouille gardée au rappel. Les bonus
-- sont figés au départ de chaque fouille (colonne « bonuses », migration 0169).
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"modifier","param":"digRate","value":33,"scope":"self","conditions":[]}]'::jsonb
WHERE "id" = 'arena-trap'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'param' = 'digRate');--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"modifier","param":"digRate","value":10,"scope":"self","conditions":[]}]'::jsonb
WHERE "id" = 'sand-veil'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'param' = 'digRate');--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"modifier","param":"digDescent","value":50,"scope":"team","conditions":[]}]'::jsonb
WHERE "id" = 'sand-rush'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'param' = 'digDescent');--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"modifier","param":"digDescent","value":10,"scope":"team","conditions":[]}]'::jsonb
WHERE "id" = 'sand-force'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'param' = 'digDescent');--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"keepDigOnRecall","conditions":[]}]'::jsonb
WHERE "id" = 'solid-rock'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'type' = 'keepDigOnRecall');--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Talents des souterrains : équilibrage', 'Mise en production des talents des souterrains (migrations 0169-0170). Piège Sable (Taupiqueur, Triopikeur, Kraknoix) : cadence de fouille +33 % pour lui ; Voile Sable : +10 % pour lui ; Ruée Sable (Sabelette, Sablaireau, caché) : descente +50 % pour l’équipe ; Force Sable : descente +10 % pour l’équipe ; Roc Solide (Camérupt, Rhinastoc) : rappelée avant la fin, la fouille rapporte ce qu’elle a trouvé. Les descentes s’additionnent sans plafond (trois Sablaireau : +150 %, Cœur de la Terre en 4 h). Surveiller si les objets du Cœur deviennent trop faciles, et vérifier dans Admin → Talents que les cinq talents ont bien reçu leur effet de fouille. Réglable dans Admin → Talents (groupe « Souterrains » des modificateurs).', NULL);
