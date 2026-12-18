-- L'onglet « Équipe Pkmn » disparaît : les équipes se gèrent depuis le PC (bouton « Équipes Pkmn »).
-- L'identifiant `teams` est retiré des groupes du menu (en gardant l'ordre des autres onglets et
-- les titres des sections) et des conditions de déblocage des onglets, dans toutes les versions du
-- contenu ; les autres réglages de l'admin ne bougent pas.
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{menu,groups}',
  (
    SELECT jsonb_agg(g - 'teams' ORDER BY i)
    FROM jsonb_array_elements("data"->'menu'->'groups') WITH ORDINALITY AS x(g, i)
  )
)
WHERE jsonb_typeof("data"->'menu'->'groups') = 'array'
  AND ("data"->'menu'->'groups')::text LIKE '%"teams"%';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = "data" #- '{tabUnlocks,teams}'
WHERE "data"->'tabUnlocks' ? 'teams';--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équipes enregistrées gérées depuis le PC', 'Mise en production de la suppression de l’onglet « Équipe Pkmn » (migration 0226) : les équipes se créent et se modifient depuis le bouton « Équipes Pkmn » du PC. Vérifier que l’onglet n’apparaît plus dans le menu, que Réglages → Menu ne signale aucun onglet inconnu, et que les équipes des joueurs sont toujours proposées au départ des expéditions, combats et donjons.', NULL);
