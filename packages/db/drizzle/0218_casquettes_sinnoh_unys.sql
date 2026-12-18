-- Pikachu Casquette de Sinnoh (Routes 201 et 202, avec Tortipouss dans l'équipe) et Pikachu
-- Casquette d'Unys (Routes 1 et 2, avec Gruikui), comme les autres casquettes : rencontres
-- spéciales ajoutées à la suite de celles déjà réglées dans l'admin, versions publiée et brouillon.
-- Même liste que seed/special-encounters.ts. Idempotente (rien si la forme y est déjà).
UPDATE "zones" z
SET "special_encounters" = z."special_encounters" || '[{"speciesId":25,"formId":10096,"minLevel":3,"maxLevel":5,"requiredSpeciesId":387,"requiredFormId":null,"chance":2,"hint":"Une casquette noire et bleue repose au bord du chemin, là où un dresseur gagna la confiance d’une petite tortue au bourgeon sur la tête."}]'::jsonb
FROM "content_versions" cv
WHERE cv."id" = z."content_version_id" AND cv."status" IN ('published', 'draft')
  AND z."id" = 'route-201'
  AND NOT z."special_encounters" @> '[{"formId":10096}]'::jsonb;--> statement-breakpoint
UPDATE "zones" z
SET "special_encounters" = z."special_encounters" || '[{"speciesId":25,"formId":10097,"minLevel":3,"maxLevel":5,"requiredSpeciesId":498,"requiredFormId":null,"chance":2,"hint":"Une casquette rouge et blanche traîne près des cendres d’un feu de camp, là où un dresseur recueillit un petit cochon de feu abandonné."}]'::jsonb
FROM "content_versions" cv
WHERE cv."id" = z."content_version_id" AND cv."status" IN ('published', 'draft')
  AND z."id" = 'route-1-unys'
  AND NOT z."special_encounters" @> '[{"formId":10097}]'::jsonb;--> statement-breakpoint
-- Page « À faire » : ces deux casquettes ne sont plus introuvables.
UPDATE "admin_tasks"
SET "details" = replace("details", ' Pikachu Casquette de Sinnoh aussi, comme les autres casquettes.', '')
WHERE "title" = 'Sinnoh : formes encore introuvables';--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = replace("details", ' Pikachu Casquette d’Unys aussi, comme les autres casquettes.', '')
WHERE "title" = 'Unys : formes encore introuvables';
