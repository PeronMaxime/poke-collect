-- Clé de Voûte : premier objet d'invocation (effet « summon »). Utilisée depuis le sac, elle est
-- consommée et invoque Spiritomb (N.60, 3 IV parfaits) pour un combat réglé comme un combat
-- légendaire (PV ×4, statistiques ×1,1, déchaînement +20 % sous la moitié des PV, 5 minutes), sans
-- Pokédex régional imposé ; vaincu, il se capture d'une seule Ball à 40 %. Ajoutée dans chaque
-- version de contenu, et dans les Profondeurs des souterrains (1 % par coup de pioche). Même contenu
-- que le seed (packages/content/src/seed/underground.ts). Ajouts sans écraser : un objet déjà là ou
-- déjà dans la table ne change pas. Suivi dans « À faire ».
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
SELECT v."id", 'odd-keystone', 'Clé de Voûte', 'Une pierre étrange où sommeillent 108 esprits. Utilisée depuis le sac, elle invoque Spiritomb pour un combat.', NULL, 'misc', 'epic', NULL,
  '[{"type":"summon","speciesId":442,"formId":null,"level":60,"perfectIvs":3,"battle":{"level":null,"iv":31,"hpMultiplier":4,"statMultiplier":1.1,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":40}}]'::jsonb
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "loot_tables" t SET "entries" = t."entries" || '[{"itemId":"odd-keystone","chance":0.01,"min":1,"max":1}]'::jsonb
WHERE t."id" = 'butin-souterrains-profondeurs'
  AND EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = t."content_version_id" AND i."id" = 'odd-keystone')
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(t."entries") AS o WHERE o.value->>'itemId' = 'odd-keystone');--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage de la Clé de Voûte', 'Mise en production des invocations (Clé de Voûte → Spiritomb). Réglages de départ : 1 % par coup de pioche dans les Profondeurs des souterrains ; Spiritomb N.60, PV ×4, statistiques ×1,1, capture à 40 % d''une seule Ball, clé consommée au lancement du combat. Surveiller combien de clés tombent et si le combat est trop facile ou trop dur (Admin → Objets → Clé de Voûte, table de butin « Souterrains — Profondeurs »).', NULL);
