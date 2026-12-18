-- Page « À faire » : formes de combat obtenues en combat (Morphéo, Ceriflor, Darumacho, Meloetta).
-- La tâche de 0215 les disait introuvables : corrigée seulement si elle n’a pas été retouchée.
UPDATE "admin_tasks"
SET "details" = 'Miasmax Gigamax et Paragruel Femelle (Hisui) restent introuvables : l’admin les signale en alerte dans « Cohérence ». Pikachu Casquette d’Unys aussi, comme les autres casquettes. (Darumacho Transe et Meloetta Danse s’obtiennent désormais en combat.)'
WHERE "title" = 'Unys : formes encore introuvables'
  AND "details" = 'Darumacho Transe, Meloetta Danse (formes de combat), Miasmax Gigamax et Paragruel Femelle (Hisui) restent introuvables : l’admin les signale en alerte dans « Cohérence ». Pikachu Casquette d’Unys aussi, comme les autres casquettes.';
--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Formes de combat : Darumacho de Galar', 'Les formes de combat s’obtiennent en combat (mise en production d’Unys). La collection « Formes de combat de Darumacho » demande aussi la Transe de Galar, que seul un Darumacho de Galar avec Mode Transe peut prendre : il ne s’obtient nulle part pour l’instant. À traiter avec Galar, ou retirer cette forme de la collection.', NULL),
('watch', 'Formes de combat', 'Morphéo (Solaire, Eau de Pluie, Blizzard), Ceriflor Ensoleillé, Darumacho Transe et Meloetta Danse se prennent en combat et remplissent leur collection. Vérifier après le déploiement qu’une forme prise apparaît bien dans la collection, et surveiller l’équilibrage de Darumacho (Transe : attaque spéciale) et de Meloetta (Danse : attaque physique).', NULL);
