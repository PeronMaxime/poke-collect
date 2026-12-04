-- Multi-Type, le talent d'Arceus : il prend le type de la Plaque qu'il tient (brique
-- « heldItemType »), dans chaque version de contenu. Les deux modificateurs d'attente posés par
-- 0157 (+15 % de dégâts infligés, −10 % de dégâts subis) sont remplacés seulement s'ils n'ont pas
-- été retouchés dans l'admin ; sinon la brique s'ajoute à côté. Les Plaques restent à créer : suivi
-- dans « À faire ».
UPDATE "abilities" SET "effects" = '[{"type":"heldItemType","conditions":[]}]'::jsonb
WHERE "id" = 'multitype'
  AND "effects" = '[{"type":"modifier","param":"damageDealt","value":15,"scope":"self","conditions":[]},{"type":"modifier","param":"damageTaken","value":-10,"scope":"self","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = "effects" || '[{"type":"heldItemType","conditions":[]}]'::jsonb
WHERE "id" = 'multitype'
  AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements("effects") AS e WHERE e.value->>'type' = 'heldItemType');--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT v."id", 'multitype', '', '[{"type":"heldItemType","conditions":[]}]'::jsonb
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Multi-Type : créer les Plaques d’Arceus', 'Mise en production du talent Multi-Type (migration 0167). Le talent est prêt : un Arceus qui a son talent et tient une Plaque passe dans la forme de ce type (Arceus Feu…), attaque comprise, et la forme entre au Pokédex. Il manque les Plaques : chacune est un objet tenu (catégorie « Objet tenu ») avec deux effets, « Objet tenu à bonus » (dégâts du type, +20 % comme le Charbon) et « Changement de type » (le même type), plus une source pour les obtenir. Vérifier aussi dans Admin → Talents que Multi-Type n’a gardé que la brique « Type de la Plaque tenue » (les anciens modificateurs n’y restent que s’ils avaient été retouchés).', NULL);
