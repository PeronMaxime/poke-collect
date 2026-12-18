-- Réglages faits dans l'admin en local les 16 et 17 décembre, reportés pour la production.
-- Talents d'Unys (créés par 0214) : chaque effet n'est remplacé que s'il a encore la valeur de 0214,
-- un réglage fait depuis dans l'admin est gardé. Six talents nouveaux, ajoutés aux versions de
-- contenu qui ont Unys, sans écraser un talent du même nom.
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"damageDealt","value":-30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]}]'::jsonb
WHERE "id" = 'defeatist'
  AND "effects" = '[{"type":"modifier","param":"damageDealt","value":-30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]},{"type":"modifier","param":"speed","value":20,"scope":"self","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"contactDamage","conditions":[],"fraction":0.02}]'::jsonb
WHERE "id" = 'iron-barbs'
  AND "effects" = '[{"type":"contactDamage","conditions":[],"fraction":0.125}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"specialAttack","value":30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]},{"type":"modifier","param":"attack","value":30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]}]'::jsonb
WHERE "id" = 'zen-mode'
  AND "effects" = '[{"type":"modifier","param":"specialAttack","value":30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"suppressAbility","conditions":[]}]'::jsonb
WHERE "id" = 'mummy'
  AND "effects" = '[{"type":"modifier","param":"damageTaken","value":-10,"scope":"self","conditions":[]},{"type":"contactDamage","conditions":[],"fraction":0.05}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"damageDealt","value":10,"scope":"self","conditions":[]},{"type":"suppressAbility","conditions":[]}]'::jsonb
WHERE "id" IN ('teravolt', 'turboblaze')
  AND "effects" = '[{"type":"modifier","param":"damageDealt","value":15,"scope":"self","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"critChance","value":50,"scope":"team","conditions":[]},{"type":"modifier","param":"capture","value":20,"scope":"team","conditions":[]}]'::jsonb
WHERE "id" = 'victory-star'
  AND "effects" = '[{"type":"modifier","param":"damageDealt","value":10,"scope":"team","conditions":[]},{"type":"modifier","param":"capture","value":5,"scope":"team","conditions":[]}]'::jsonb;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", t."id", '', t."effects"
FROM "regions" r
CROSS JOIN (VALUES
  ('eelevate', '[{"type":"modifier","param":"damageTaken","value":-75,"scope":"self","conditions":[{"type":"attackType","types":["ground"]}]}]'::jsonb),
  ('gorilla-tactics', '[{"type":"modifier","param":"attack","value":20,"scope":"self","conditions":[]}]'::jsonb),
  ('mimicry', '[{"type":"copyZoneAffinity","conditions":[]}]'::jsonb),
  ('wandering-spirit', '[{"type":"suppressAbility","conditions":[]}]'::jsonb),
  ('unseen-fist', '[{"type":"modifier","param":"damageDealt","value":20,"scope":"self","conditions":[]},{"type":"modifier","param":"speed","value":10,"scope":"self","conditions":[]}]'::jsonb),
  ('piercing-drill', '[{"type":"modifier","param":"digDescent","value":50,"scope":"team","conditions":[]},{"type":"modifier","param":"damageDealt","value":20,"scope":"self","conditions":[]}]'::jsonb)
) AS t("id", "effects")
WHERE r."id" = 'unys'
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Casino : ouvert au 3e badge de Johto au lieu de la victoire contre Blanche (même moment, mais
-- sans dépendre d'un dresseur). Seulement si la condition est encore celle de 0205.
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{tabUnlocks,casino}', '{"type":"badgeCount","count":3,"regionId":"johto"}'::jsonb)
WHERE "data"->'tabUnlocks'->'casino' = '{"type":"trainerDefeated","trainerId":"blanche"}'::jsonb;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Talents d’Unys et ouverture du Casino', 'Mise en production de la migration 0231 (réglages de l’admin locale des 16-17 décembre). Talents retouchés : Défaitiste (sans le bonus de Vitesse), Épine de Fer (2 % des PV au contact), Mode Transe (+30 % Attaque aussi), Momie, Téra-Voltage et TurboBrasier (talent adverse neutralisé, +10 % de dégâts), Victorieux (+50 % de critiques, +20 % de capture pour l’équipe). Nouveaux : eelevate, gorilla-tactics, mimicry, wandering-spirit, unseen-fist, piercing-drill. Un talent déjà retouché dans l’admin de production n’a pas été modifié : le vérifier dans Contenu → Talents. Le Casino s’ouvre au 3e badge de Johto (sauf si la condition avait été changée en production).', NULL);
