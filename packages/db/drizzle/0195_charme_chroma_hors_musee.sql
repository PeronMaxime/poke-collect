-- Musée : le Charme Chroma n'agit que dans le sac ; l'exposer retirerait son effet. Il n'est donc
-- pas exposable (versions publiées et brouillons). Les autres objets gardent la valeur par défaut.
UPDATE "items" SET "museum" = false WHERE "id" = 'shiny-charm';
