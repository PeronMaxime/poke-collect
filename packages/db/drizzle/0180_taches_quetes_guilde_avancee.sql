-- Page « À faire » : les suites des quêtes de guilde selon l’avancée des membres (une quête de
-- donjons ou d’œufs n’est tirée que si plusieurs membres ont débloqué les Donjons ou la Pension ;
-- mise en production du 25 novembre, Sinnoh et souterrains).
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Quêtes de guilde selon l’avancée des membres', 'Une quête dont l’onglet est à débloquer (Donjons pour « donjons réussis », Pension pour « œufs éclos ») n’est tirée que si 2 membres l’ont débloqué (tous dans une guilde plus petite). Les quêtes déjà tirées restent jusqu’à la fin de leur période : Contenu → Guildes, « Réinitialiser les quêtes de guilde » pour appliquer tout de suite. Seuil : Équilibrage → Guildes. Surveiller que les petites guildes gardent assez de quêtes difficiles à tirer.', NULL);
