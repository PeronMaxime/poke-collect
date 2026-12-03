-- Le Musée devient le Laboratoire (le nom « Musée » est gardé pour un bâtiment à venir) : les clés
-- `museum` du contenu et des places d'assistant deviennent `laboratory`. Les valeurs réglées dans
-- l'admin sont gardées telles quelles ; seules les clés changent de nom, dans toutes les versions
-- du contenu (une version archivée restaurée doit encore passer la validation).
UPDATE "balance_settings"
SET "data" = ("data" - 'museum') || jsonb_build_object('laboratory', "data"->'museum')
WHERE "data" ? 'museum' AND NOT ("data" ? 'laboratory');--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{tabUnlocks}',
  (("data"->'tabUnlocks') - 'museum') || jsonb_build_object('laboratory', "data"->'tabUnlocks'->'museum')
)
WHERE "data"->'tabUnlocks' ? 'museum';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{facilityUnlocks}',
  (("data"->'facilityUnlocks') - 'museum') || jsonb_build_object('laboratory', "data"->'facilityUnlocks'->'museum')
)
WHERE "data"->'facilityUnlocks' ? 'museum';--> statement-breakpoint
-- Groupes du menu : des listes d'identifiants d'onglets, où « museum » n'apparaît qu'en entier.
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{menu,groups}',
  replace(("data"->'menu'->'groups')::text, '"museum"', '"laboratory"')::jsonb
)
WHERE ("data"->'menu'->'groups')::text LIKE '%"museum"%';--> statement-breakpoint
-- Assistants en poste au Musée : même place, au Laboratoire.
UPDATE "assistants" SET "post" = 'laboratory' WHERE "post" = 'museum';--> statement-breakpoint
-- Descriptions des fossiles (« Le Musée peut en faire renaître… ») : seul le nom change.
UPDATE "items"
SET "description" = replace("description", 'Musée', 'Laboratoire')
WHERE "description" LIKE '%Musée%';--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Le Musée devient le Laboratoire', 'Mise en production du renommage du Musée en Laboratoire (migration 0191). Réglages (places, déblocage de l’onglet, paliers des bâtiments, groupes du menu), assistants en poste et descriptions des fossiles renommés. Vérifier que l’onglet et le widget « Laboratoire » s’affichent à leur place dans le menu, que les fossiles en cours de restauration et leurs assistants y sont toujours, et que Réglages → Équilibrage et Progression → Bâtiments montrent les mêmes valeurs qu’avant. Les anciens liens #museum (notifications déjà reçues) mènent au Laboratoire.', NULL);
