-- Plaques d'Arceus : une source. Dans chaque version de contenu qui a la quête d'Arceus, la quête de
-- forme « Les Plaques d'Arceus » (son objet de quête, la Page de carnet, et son dresseur, Basile),
-- puis, dans chaque version, la table de butin des 17 Plaques (1 % chacune par coup de pioche) et
-- la destination « Strates Originelles » des souterrains : choisie au départ d'une fouille à la
-- place du Cœur de la Terre (même durée d'entrée), ouverte par la quête. Même contenu que le seed
-- (sinnoh-quests.ts, underground.ts). Ajouts sans écraser : rien de ce qui existe déjà ne change ;
-- la destination ne s'ajoute que si le Cœur de la Terre, la quête et la table sont là. La tâche
-- « Plaques d'Arceus : leur donner une source » de 0168 est close, une tâche de suivi la remplace.
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects")
SELECT q."content_version_id", 'page-de-carnet', 'Page de carnet', 'Page arrachée au carnet d’un montagnard, couverte de plans de galeries qui descendent toujours plus bas.', '/api/sprites/items/journal.png', 'quest', 'rare', NULL, '[]'::jsonb
FROM "quests" q
WHERE q."id" = 'arceus'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT q."content_version_id", 'quete-plaques-basile', 'sinnoh', 'ruines-bonville', 148, 'Basile', 'Montagnard', '/api/sprites/trainers/hiker-gen4.png', '[{"speciesId":76,"formId":null,"level":86,"iv":31,"nature":null},{"speciesId":464,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":450,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":473,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":472,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":445,"formId":null,"level":90,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 25000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'plaques-arceus'
FROM "quests" q
WHERE q."id" = 'arceus'
  AND EXISTS (SELECT 1 FROM "zones" z WHERE z."content_version_id" = q."content_version_id" AND z."id" = 'ruines-bonville')
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT q."content_version_id", 'plaques-arceus', 'form', 19, 'Les Plaques d’Arceus', 'À la naissance du monde, Arceus aurait semé ses plaques sous Sinnoh. Un vieux montagnard connaît le chemin des strates où elles dorment : terminer la quête ouvre les Strates Originelles des souterrains.', NULL, 'sinnoh', true, '{"type":"questCompleted","questId":"arceus"}'::jsonb, '[{"name":"L’appel des plaques","description":"Réussis une expédition aux Colonnes Lances avec Arceus dans l’équipe.","condition":{"type":"expedition","zoneId":"colonnes-lances","count":1,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[493],"weathers":[],"timeOfDay":null},"outcome":"Arceus fixe le sol, immobile. Sous ses sabots, la pierre luit un instant de seize couleurs : ses plaques l’appellent, quelque part sous Sinnoh."},{"name":"Le carnet du montagnard","description":"Trouve 3 Pages de carnet au Mont Couronné.","condition":{"type":"questItem","itemId":"page-de-carnet","count":3,"zoneId":"mont-couronne","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les pages décrivent des galeries creusées plus bas que le Cœur de la Terre, et un passage gardé sous les Ruines de Bonville."},{"name":"Les creuseurs","description":"Capture 10 Pokémon Sol à Sinnoh.","condition":{"type":"catchPokemon","count":10,"pokemonType":"ground","speciesId":null,"zoneId":null},"outcome":"Avec autant de Pokémon Sol, aucune roche ne te résistera. Il ne reste qu’à trouver l’auteur du carnet."},{"name":"Le passage des ruines","description":"Réussis 2 expéditions aux Ruines de Bonville avec 2 Pokémon Sol de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"ruines-bonville","count":2,"memberType":"ground","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Sous les ruines, tes Pokémon dégagent un escalier taillé dans le roc. Un montagnard t’y attend, pioche à l’épaule."},{"name":"Le gardien des strates","description":"Basile garde l’accès aux Strates Originelles et veut voir ce que valent tes Pokémon : bats-le (quête).","condition":{"type":"trainerDefeated","trainerId":"quete-plaques-basile"},"outcome":"« Tu as la force qu’il faut. » Basile te tend sa propre trouvaille, une Plaque Terre : « Les autres dorment dans les Strates Originelles. Au départ d’une fouille, choisis-les à la place du Cœur de la Terre. »"}]'::jsonb, '{"currency":50000,"items":[{"itemId":"earth-plate","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[]}'::jsonb
FROM "quests" q
WHERE q."id" = 'arceus'
  AND EXISTS (SELECT 1 FROM "trainers" t WHERE t."content_version_id" = q."content_version_id" AND t."id" = 'quete-plaques-basile')
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT v."id", 'butin-souterrains-strates', 'Souterrains — Strates Originelles', coalesce((
  SELECT jsonb_agg(e.value ORDER BY e.ordinality)
  FROM jsonb_array_elements('[{"itemId":"flame-plate","chance":0.01,"min":1,"max":1},{"itemId":"splash-plate","chance":0.01,"min":1,"max":1},{"itemId":"zap-plate","chance":0.01,"min":1,"max":1},{"itemId":"meadow-plate","chance":0.01,"min":1,"max":1},{"itemId":"icicle-plate","chance":0.01,"min":1,"max":1},{"itemId":"fist-plate","chance":0.01,"min":1,"max":1},{"itemId":"toxic-plate","chance":0.01,"min":1,"max":1},{"itemId":"earth-plate","chance":0.01,"min":1,"max":1},{"itemId":"sky-plate","chance":0.01,"min":1,"max":1},{"itemId":"mind-plate","chance":0.01,"min":1,"max":1},{"itemId":"insect-plate","chance":0.01,"min":1,"max":1},{"itemId":"stone-plate","chance":0.01,"min":1,"max":1},{"itemId":"spooky-plate","chance":0.01,"min":1,"max":1},{"itemId":"draco-plate","chance":0.01,"min":1,"max":1},{"itemId":"dread-plate","chance":0.01,"min":1,"max":1},{"itemId":"iron-plate","chance":0.01,"min":1,"max":1},{"itemId":"pixie-plate","chance":0.01,"min":1,"max":1}]'::jsonb) WITH ORDINALITY AS e
  WHERE EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = v."id" AND i."id" = e.value->>'itemId')
), '[]'::jsonb)
FROM "content_versions" v
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (b."data"->'underground'->'tiers') || jsonb_build_array('{"id":"strates-originelles","name":"Strates Originelles","minMinutes":600,"lootTableId":"butin-souterrains-strates","unlock":{"type":"questCompleted","questId":"plaques-arceus"},"alternativeTo":"coeur"}'::jsonb))
WHERE jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'coeur' AND NOT (t.value ? 'alternativeTo')
  )
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'strates-originelles'
  )
  AND EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = b."content_version_id" AND q."id" = 'plaques-arceus')
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-strates');
--> statement-breakpoint
UPDATE "admin_tasks" SET "done_at" = now()
WHERE "title" = 'Plaques d’Arceus : leur donner une source' AND "done_at" IS NULL;--> statement-breakpoint
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('watch', 'Équilibrage des Strates Originelles', 'Mise en production des Plaques d’Arceus (migrations 0173-0174). La quête de forme « Les Plaques d’Arceus » (Sinnoh, après la quête d’Arceus) donne la Plaque Terre et ouvre les Strates Originelles : au départ d’une fouille, le joueur les choisit à la place du Cœur de la Terre (même zone, après 10 h). Les 17 Plaques y sont à 1 % chacune par coup de pioche : environ 7 Plaques par fouille de 24 h à 3 Pokémon, chaque Plaque ayant environ une chance sur trois d’en faire partie. Surveiller si elles sont trop rares ou trop faciles à monter au niveau maximal (Admin → Tables de butin, « Souterrains — Strates Originelles »), et si la quête bloque (Basile, niveaux 86 à 90).', NULL);
