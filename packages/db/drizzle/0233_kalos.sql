-- Kalos (X et Y) : parcours des 8 arènes, Ligue (Dianthéa), Lysandre au Repaire Team Flare, zones
-- spéciales (starters, Dimoclès, motifs Poké Ball et Fantaisie de Lépidonille), 6 quêtes de
-- légendaires et fabuleux (sans fuyard) et 3 quêtes de formes (Hoopa Déchaîné, Floette Éternelle,
-- formes de Zygarde) ; région activée, avec ses légendaires et ses starters, 12 Méga-Évolutions et
-- leurs donjons, 17 talents. Puis les fossiles de Kalos et le Nid des Cellules dans les souterrains,
-- Trousselin au casino et Pikachu Casquette de Kalos.
-- Généré depuis le seed (packages/content/src/seed/kalos.ts et kalos-quests.ts). Ajouts sans écraser
-- l'existant (ON CONFLICT DO NOTHING) dans chaque version qui a Kalos ; Route 2, Tour Maîtrise,
-- Violette et Cornélia ne changent que champ par champ, si l'admin n'y a pas touché. Idempotente.
UPDATE "regions" SET "species_ids" = '[650,651,652,653,654,655,656,657,658,659,660,661,662,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,680,681,682,683,684,685,686,687,688,689,690,691,692,693,694,695,696,697,698,699,700,701,702,703,704,705,706,707,708,709,710,711,712,713,714,715,716,717,718,719,720,721]'::jsonb
WHERE "id" = 'kalos' AND "species_ids" IS NOT DISTINCT FROM '[650,651,652,653,654,655,656,657,658,659,660,661,662,663,664,665,666,667,668,669,670,671,672,673,674,675,676,677,678,679,680,681,682,683,684,685,686,687,688,689,690,691,692,693,694,695,696,697,698,699,700,701,702,703,704,705,706,707,708,709,710,711,712,713,714,715]'::jsonb;--> statement-breakpoint
UPDATE "regions" SET "starter_species_ids" = '[650,653,656]'::jsonb
WHERE "id" = 'kalos' AND "starter_species_ids" IS NOT DISTINCT FROM '[]'::jsonb;--> statement-breakpoint
UPDATE "regions" SET "enabled" = true WHERE "id" = 'kalos';--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'aroma-veil', '', '[{"type":"modifier","param":"happiness","value":15,"scope":"team","conditions":[]},{"type":"statusImmunity","statuses":["paralysis","sleep"],"scope":"team","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'aura-break', '', '[{"type":"modifier","param":"damageTaken","value":-20,"scope":"self","conditions":[{"type":"attackType","types":["fairy","dark"]}]},{"type":"modifier","param":"damageDealt","value":10,"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'battle-bond', '', '[{"type":"moxie","conditions":[],"percent":15}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'bulletproof', '', '[{"type":"modifier","param":"damageTaken","value":-15,"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'cheek-pouch', '', '[{"type":"modifier","param":"lootRolls","value":10,"scope":"team","conditions":[]},{"type":"modifier","param":"restoreTime","value":-20,"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'dark-aura', '', '[{"type":"modifier","param":"damageDealt","value":15,"scope":"team","conditions":[{"type":"attackType","types":["dark"]}]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'fairy-aura', '', '[{"type":"modifier","param":"damageDealt","value":15,"scope":"team","conditions":[{"type":"attackType","types":["fairy"]}]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'flower-veil', '', '[{"type":"modifier","param":"damageTaken","value":-10,"scope":"team","conditions":[{"type":"teamHasType","types":["grass"]}]},{"type":"statusImmunity","statuses":["paralysis","burn","poison","sleep","freeze"],"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'fire-mane', '', '[{"type":"modifier","param":"damageDealt","value":20,"scope":"self","conditions":[{"type":"attackType","types":["fire"]}]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'gale-wings', '', '[{"type":"modifier","param":"speed","value":50,"scope":"self","conditions":[{"type":"fullHp"}]},{"type":"modifier","param":"expeditionDuration","value":-5,"scope":"team","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'gooey', '', '[{"type":"modifier","param":"damageTaken","value":-10,"scope":"self","conditions":[{"type":"attackCategory","category":"physical"}]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'grass-pelt', '', '[{"type":"modifier","param":"defense","value":20,"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'magician', '', '[{"type":"modifier","param":"lootRolls","value":15,"scope":"team","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'power-construct', '', '[{"type":"modifier","param":"damageTaken","value":-30,"scope":"self","conditions":[{"type":"hpBelow","fraction":0.5}]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'stance-change', '', '[{"type":"modifier","param":"damageDealt","value":10,"scope":"self","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'sweet-veil', '', '[{"type":"statusImmunity","statuses":["sleep"],"scope":"team","conditions":[]},{"type":"modifier","param":"happiness","value":10,"scope":"team","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "abilities" ("content_version_id", "id", "description", "effects")
SELECT r."content_version_id", 'symbiosis', '', '[{"type":"modifier","param":"lootRolls","value":10,"scope":"team","conditions":[]},{"type":"modifier","param":"restoreTime","value":-10,"scope":"team","conditions":[]}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'jaw-fossil', 'Fossile Mâchoire', 'Un fossile ancien. Le Laboratoire peut en faire renaître un Ptyranidur.', NULL, 'fossil', 'rare', 1000, '[{"type":"fossil","speciesId":696,"formId":null,"level":10,"minutes":180}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'sail-fossil', 'Fossile Nageoire', 'Un fossile ancien. Le Laboratoire peut en faire renaître un Amagara.', NULL, 'fossil', 'rare', 1000, '[{"type":"fossil","speciesId":698,"formId":null,"level":10,"minutes":180}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'chesnaughtite', 'Blindépiquite', 'Une Méga-Gemme, laissée par Méga-Blindépique au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10292}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'delphoxite', 'Goupelinite', 'Une Méga-Gemme, laissée par Méga-Goupelin au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10293}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'greninjite', 'Amphinolite', 'Une Méga-Gemme, laissée par Méga-Amphinobi au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10294}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'pyroarite', 'Néméliosite', 'Une Méga-Gemme, laissée par Méga-Némélios au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10295}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'floettite', 'Floettite', 'Une Méga-Gemme, laissée par Méga-Floette au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10296}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'meowsticite', 'Mistigrixite', 'Une Méga-Gemme, laissée par Méga-Mistigrix au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10314}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'malamarite', 'Sepiatrocite', 'Une Méga-Gemme, laissée par Méga-Sepiatroce au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10297}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'barbaracite', 'Golgopathite', 'Une Méga-Gemme, laissée par Méga-Golgopathe au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10298}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'dragalgite', 'Kravarekite', 'Une Méga-Gemme, laissée par Méga-Kravarech au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10299}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'hawluchanite', 'Brutalibrite', 'Une Méga-Gemme, laissée par Méga-Brutalibré au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10300}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'zygardite', 'Zygardite', 'Une Méga-Gemme, laissée par Méga-Zygarde au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10301}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'diancite', 'Diancite', 'Une Méga-Gemme, laissée par Méga-Diancie au fond de son donjon.', NULL, 'megaStone', 'legendary', NULL, '[{"type":"megaEvolution","formId":10075}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'eclat-de-ramure', 'Éclat de ramure', 'Éclat de corne aux sept couleurs, tombé d’une ramure immense. Les plantes poussent partout où on le pose.', '/api/sprites/items/shiny-stone.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'plume-de-destruction', 'Plume de destruction', 'Plume rouge et noire, froide comme la pierre. L’herbe fane à son contact.', '/api/sprites/items/reaper-cloth.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'cellule-egaree', 'Cellule égarée', 'Petit être vert et gélatineux trouvé dans la Grotte Coda. Il ne pense pas, mais il semble chercher les siens.', '/api/sprites/items/sun-stone.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'eclat-de-diamant-rose', 'Éclat de diamant rose', 'Fragment d’un diamant rose sans le moindre défaut. Il s’éteint un peu plus chaque jour.', '/api/sprites/items/star-piece.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'anneau-dore', 'Anneau doré', 'Anneau d’or qui ne montre pas ce qu’il y a derrière lui, mais un tout autre endroit.', '/api/sprites/items/relic-gold.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'soupape-fumante', 'Soupape fumante', 'Soupape de métal d’où s’échappe encore de la vapeur. Aucune machine de la Centrale n’en utilise de pareille.', '/api/sprites/items/iron-ball.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'fragment-du-sceau', 'Fragment du sceau', 'Morceau d’un sceau ancien, couvert de signes. Il murmure quand Hoopa s’en approche.', '/api/sprites/items/relic-copper.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'petale-eternel', 'Pétale éternel', 'Pétale rouge et noir qui n’a pas fané depuis trois mille ans.', '/api/sprites/items/red-shard.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'cellule-de-zygarde', 'Cellule de Zygarde', 'Une des innombrables Cellules qui composent le corps de Zygarde. Ensemble, elles brillent plus fort.', '/api/sprites/items/leaf-stone.png', 'quest', 'rare', NULL, '[]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'vase-scelle', 'Vase Scellé', 'Vase où dort la vraie puissance de Hoopa. Tenu par Hoopa, il le fait passer en Hoopa Déchaîné.', '/api/sprites/items/prison-bottle.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10086}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'fleur-eternelle', 'Fleur Éternelle', 'La fleur qu’A.Z. offrit à son compagnon il y a trois mille ans. Tenue par Floette, elle lui donne la forme de Floette Éternelle.', '/api/sprites/pokemon/10061.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10061}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'cube-zygarde', 'Cube de Zygarde', 'Cube où se rassemblent toutes les Cellules d’un Zygarde. Tenu par Zygarde, il le fait passer en Forme Parfaite.', '/api/sprites/items/zygarde-cube.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10120}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'cellules-zygarde-10', 'Cellules de Zygarde 10 %', 'Une poignée de Cellules. Tenues par Zygarde, elles le font passer en Forme 10 %, celle d’un grand chien noir.', '/api/sprites/pokemon/10181.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10181}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'coeur-rouge-zygarde', 'Cœur rouge de Zygarde', 'Un Cœur qui rassemble les Cellules. Tenu par Zygarde, il le fait passer en Forme 10 %, prête au Rassemblement.', '/api/sprites/pokemon/10181.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10118}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "items" ("content_version_id", "id", "name", "description", "icon", "category", "rarity", "sell_price", "effects", "museum")
SELECT r."content_version_id", 'coeur-bleu-zygarde', 'Cœur bleu de Zygarde', 'Un Cœur qui rassemble les Cellules. Tenu par Zygarde, il garde sa Forme 50 %, prête au Rassemblement.', '/api/sprites/pokemon/718.png', 'formItem', 'legendary', NULL, '[{"type":"formChange","formId":10119}]'::jsonb, true
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-profondeurs-kalos', 'Souterrains — Profondeurs (Kalos)', '[{"itemId":"jaw-fossil","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-cavernes-kalos', 'Souterrains — Cavernes Oubliées (Kalos)', '[{"itemId":"sail-fossil","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-souterrains-nid-cellules', 'Souterrains — Nid des Cellules', '[{"itemId":"cellules-zygarde-10","chance":0.02,"min":1,"max":1},{"itemId":"coeur-rouge-zygarde","chance":0.02,"min":1,"max":1},{"itemId":"coeur-bleu-zygarde","chance":0.02,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "loot_tables" SET "name" = 'Butin — Route 2'
WHERE "id" = 'butin-zone-route-2-kalos' AND "name" IS NOT DISTINCT FROM 'Butin — Route 2 de Kalos';--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-foret-de-neuvartault', 'Butin — Forêt de Neuvartault', '[{"itemId":"poke-ball","chance":0.41,"min":1,"max":3},{"itemId":"great-ball","chance":0.15,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"pomeg-berry","chance":0.015,"min":1,"max":1},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-3-kalos', 'Butin — Routes 3 et 22', '[{"itemId":"poke-ball","chance":0.41,"min":1,"max":3},{"itemId":"great-ball","chance":0.15,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-4-kalos', 'Butin — Route 4', '[{"itemId":"poke-ball","chance":0.41,"min":1,"max":3},{"itemId":"great-ball","chance":0.15,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-5-kalos', 'Butin — Route 5', '[{"itemId":"poke-ball","chance":0.42,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-palais-chaydeuvre', 'Butin — Allée du Palais Chaydeuvre', '[{"itemId":"poke-ball","chance":0.42,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-7-kalos', 'Butin — Route 7', '[{"itemId":"poke-ball","chance":0.42,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.015,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-cave-connecterre', 'Butin — Cave Connecterre', '[{"itemId":"poke-ball","chance":0.43,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-8-kalos', 'Butin — Route 8', '[{"itemId":"poke-ball","chance":0.43,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.015,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-grotte-etincelante', 'Butin — Grotte Étincelante', '[{"itemId":"poke-ball","chance":0.43,"min":1,"max":3},{"itemId":"great-ball","chance":0.16,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.04,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.04,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-10-kalos', 'Butin — Route 10', '[{"itemId":"poke-ball","chance":0.45,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-11-kalos', 'Butin — Route 11', '[{"itemId":"poke-ball","chance":0.45,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-grotte-miroitante', 'Butin — Grotte Miroitante', '[{"itemId":"poke-ball","chance":0.45,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-12-kalos', 'Butin — Route 12', '[{"itemId":"poke-ball","chance":0.46,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-13-kalos', 'Butin — Route 13', '[{"itemId":"poke-ball","chance":0.46,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-baie-azur', 'Butin — Baie Azur', '[{"itemId":"poke-ball","chance":0.46,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.05,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.015,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-14-kalos', 'Butin — Route 14', '[{"itemId":"poke-ball","chance":0.48,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.06,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"pomeg-berry","chance":0.015,"min":1,"max":1},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-hotel-desolation', 'Butin — Route 16 et Hôtel Désolation', '[{"itemId":"poke-ball","chance":0.48,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.06,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-caverne-gelee', 'Butin — Caverne Gelée', '[{"itemId":"poke-ball","chance":0.49,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.07,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-grotte-coda', 'Butin — Grotte Coda', '[{"itemId":"poke-ball","chance":0.5,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.07,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-19-kalos', 'Butin — Route 19', '[{"itemId":"poke-ball","chance":0.5,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.07,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.015,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-victoire-kalos', 'Butin — Route Victoire de Kalos', '[{"itemId":"poke-ball","chance":0.51,"min":1,"max":3},{"itemId":"great-ball","chance":0.19,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.08,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-route-21-kalos', 'Butin — Route 21', '[{"itemId":"poke-ball","chance":0.51,"min":1,"max":3},{"itemId":"great-ball","chance":0.19,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.08,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"nanab-berry","chance":0.015,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-labo-platane', 'Butin — Labo du Prof. Platane', '[{"itemId":"poke-ball","chance":0.46,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "loot_tables" SET "entries" = '[{"itemId":"poke-ball","chance":0.46,"min":1,"max":3},{"itemId":"great-ball","chance":0.17,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
WHERE "id" = 'butin-zone-tour-maitrise' AND "entries" IS NOT DISTINCT FROM '[{"itemId":"poke-ball","chance":0.55,"min":1,"max":3},{"itemId":"great-ball","chance":0.2,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.1,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-usine-poke-balls', 'Butin — Usine de Poké Balls', '[{"itemId":"poke-ball","chance":0.48,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.06,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-village-pokemon', 'Butin — Village Pokémon', '[{"itemId":"poke-ball","chance":0.5,"min":1,"max":3},{"itemId":"great-ball","chance":0.18,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.07,"min":1,"max":3},{"itemId":"razz-berry","chance":0.02,"min":1,"max":1},{"itemId":"pomeg-berry","chance":0.015,"min":1,"max":1},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-repaire-team-flare', 'Butin — Repaire Team Flare', '[{"itemId":"poke-ball","chance":0.55,"min":1,"max":3},{"itemId":"great-ball","chance":0.2,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.1,"min":1,"max":3},{"itemId":"sitrus-berry","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-royaume-des-diamants', 'Butin — Royaume des Diamants', '[{"itemId":"poke-ball","chance":0.52,"min":1,"max":3},{"itemId":"great-ball","chance":0.19,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.08,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-chambre-neant', 'Butin — Chambre Néant', '[{"itemId":"poke-ball","chance":0.52,"min":1,"max":3},{"itemId":"great-ball","chance":0.19,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.08,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-vallee-des-geysers', 'Butin — Vallée des Geysers', '[{"itemId":"poke-ball","chance":0.54,"min":1,"max":3},{"itemId":"great-ball","chance":0.2,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.09,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "loot_tables" ("content_version_id", "id", "name", "entries")
SELECT r."content_version_id", 'butin-zone-fond-grotte-coda', 'Butin — Fond de la Grotte Coda', '[{"itemId":"poke-ball","chance":0.54,"min":1,"max":3},{"itemId":"great-ball","chance":0.2,"min":1,"max":3},{"itemId":"ultra-ball","chance":0.09,"min":1,"max":3},{"itemId":"pomeg-berry","chance":0.01,"min":1,"max":1},{"itemId":"jaw-fossil","chance":0.01,"min":1,"max":1},{"itemId":"sail-fossil","chance":0.01,"min":1,"max":1}]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "zones" SET "name" = 'Route 2'
WHERE "id" = 'route-2-kalos' AND "name" IS NOT DISTINCT FROM 'Route 2 de Kalos';--> statement-breakpoint
UPDATE "zones" SET "description" = 'Le Chemin Progrès, qui mène de Quarellis à la Forêt de Neuvartault. Ses hautes herbes cachent les premiers Pokémon que croise tout dresseur de Kalos.'
WHERE "id" = 'route-2-kalos' AND "description" IS NOT DISTINCT FROM 'Des prés fleuris où butinent des Flabébé de toutes les couleurs.';--> statement-breakpoint
UPDATE "zones" SET "encounters" = '[{"speciesId":661,"weight":28,"minLevel":2,"maxLevel":4},{"speciesId":659,"weight":28,"minLevel":2,"maxLevel":4},{"speciesId":664,"weight":14,"minLevel":2,"maxLevel":4},{"speciesId":664,"formId":110276,"weight":6,"minLevel":2,"maxLevel":4},{"speciesId":16,"weight":8,"minLevel":2,"maxLevel":4},{"speciesId":263,"weight":8,"minLevel":3,"maxLevel":5},{"speciesId":10,"weight":8,"minLevel":3,"maxLevel":5}]'::jsonb
WHERE "id" = 'route-2-kalos' AND "encounters" IS NOT DISTINCT FROM '[{"speciesId":659,"weight":25,"minLevel":4,"maxLevel":7},{"speciesId":661,"weight":20,"minLevel":4,"maxLevel":7},{"speciesId":664,"weight":20,"minLevel":4,"maxLevel":7},{"speciesId":669,"weight":15,"minLevel":5,"maxLevel":8},{"speciesId":669,"formId":110105,"weight":8,"minLevel":5,"maxLevel":8},{"speciesId":666,"formId":110087,"weight":2,"minLevel":10,"maxLevel":12}]'::jsonb;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'foret-de-neuvartault', 'kalos', 1, 'Forêt de Neuvartault', 'Une forêt baignée d’une douce lumière, aimée de tous les amoureux de la nature. Les Lépidonille y tissent des fils de toutes les couleurs.', NULL, 'forest', 170, true, '[]'::jsonb, '["flying","rock","fire"]'::jsonb, 3, '[{"speciesId":664,"weight":14,"minLevel":3,"maxLevel":6},{"speciesId":664,"formId":110274,"weight":8,"minLevel":3,"maxLevel":6},{"speciesId":664,"formId":110273,"weight":8,"minLevel":3,"maxLevel":6},{"speciesId":661,"weight":16,"minLevel":3,"maxLevel":6},{"speciesId":13,"weight":10,"minLevel":3,"maxLevel":6},{"speciesId":25,"weight":6,"minLevel":3,"maxLevel":6},{"speciesId":511,"weight":8,"minLevel":3,"maxLevel":6},{"speciesId":513,"weight":8,"minLevel":3,"maxLevel":6},{"speciesId":515,"weight":8,"minLevel":3,"maxLevel":6}]'::jsonb, 'butin-zone-foret-de-neuvartault', '{"type":"regionDexPercent","regionId":"kalos","percent":3}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"rain","weight":3},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-3-kalos', 'kalos', 2, 'Routes 3 et 22', 'Le Chemin Ouvert et le Chemin Détour, de part et d’autre de Neuvartault. Les dresseurs s’y entraînent avant de défier leur première arène.', NULL, 'grassland', 300, true, '[]'::jsonb, '["fighting"]'::jsonb, 3, '[{"speciesId":667,"weight":14,"minLevel":4,"maxLevel":7},{"speciesId":659,"weight":18,"minLevel":4,"maxLevel":7},{"speciesId":661,"weight":16,"minLevel":4,"maxLevel":7},{"speciesId":399,"weight":14,"minLevel":4,"maxLevel":7},{"speciesId":298,"weight":10,"minLevel":4,"maxLevel":7},{"speciesId":206,"weight":8,"minLevel":4,"maxLevel":7},{"speciesId":412,"weight":8,"minLevel":4,"maxLevel":7},{"speciesId":83,"weight":4,"minLevel":5,"maxLevel":8}]'::jsonb, 'butin-zone-route-3-kalos', '{"type":"trainerDefeated","trainerId":"fillette-manon"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-4-kalos', 'kalos', 3, 'Route 4', 'La Route Fleurie, entre Neuvartault et Illumis. Ses parterres taillés au cordeau attirent des Flabébé de toutes les couleurs.', NULL, 'grassland', 450, true, '[]'::jsonb, '["poison","steel"]'::jsonb, 3, '[{"speciesId":669,"weight":14,"minLevel":6,"maxLevel":9},{"speciesId":669,"formId":110103,"weight":10,"minLevel":6,"maxLevel":9},{"speciesId":669,"formId":110104,"weight":8,"minLevel":6,"maxLevel":9},{"speciesId":669,"formId":110106,"weight":8,"minLevel":6,"maxLevel":9},{"speciesId":415,"weight":14,"minLevel":6,"maxLevel":9},{"speciesId":165,"weight":14,"minLevel":6,"maxLevel":9},{"speciesId":300,"weight":10,"minLevel":6,"maxLevel":9},{"speciesId":406,"weight":10,"minLevel":6,"maxLevel":9},{"speciesId":280,"weight":8,"minLevel":6,"maxLevel":9}]'::jsonb, 'butin-zone-route-4-kalos', '{"type":"badgeCount","count":1,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-5-kalos', 'kalos', 4, 'Route 5', 'Le Chemin du Versant, une longue pente où glissent les adeptes du roller. Les Cabriolaine y regardent passer les patineurs.', NULL, 'grassland', 500, true, '[]'::jsonb, '["fighting"]'::jsonb, 3, '[{"speciesId":674,"weight":16,"minLevel":6,"maxLevel":10},{"speciesId":672,"weight":18,"minLevel":6,"maxLevel":10},{"speciesId":676,"weight":14,"minLevel":6,"maxLevel":10},{"speciesId":659,"weight":12,"minLevel":6,"maxLevel":10},{"speciesId":84,"weight":10,"minLevel":6,"maxLevel":10},{"speciesId":316,"weight":10,"minLevel":6,"maxLevel":10},{"speciesId":311,"weight":6,"minLevel":6,"maxLevel":10},{"speciesId":312,"weight":6,"minLevel":6,"maxLevel":10},{"speciesId":63,"weight":6,"minLevel":7,"maxLevel":10}]'::jsonb, 'butin-zone-route-5-kalos', '{"type":"badgeCount","count":1,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'palais-chaydeuvre', 'kalos', 5, 'Allée du Palais Chaydeuvre', 'L’allée bordée d’arbres qui mène au palais du roi de Kalos, et ses jardins à la gloire de l’ancien souverain. Des Couafarel y sont toilettés comme à la cour.', NULL, 'urban', 700, true, '[]'::jsonb, '["fighting"]'::jsonb, 3, '[{"speciesId":677,"weight":18,"minLevel":8,"maxLevel":12},{"speciesId":679,"weight":16,"minLevel":8,"maxLevel":12},{"speciesId":676,"formId":110121,"weight":5,"minLevel":8,"maxLevel":12},{"speciesId":676,"formId":110119,"weight":5,"minLevel":8,"maxLevel":12},{"speciesId":676,"formId":110120,"weight":5,"minLevel":8,"maxLevel":12},{"speciesId":43,"weight":12,"minLevel":8,"maxLevel":12},{"speciesId":161,"weight":12,"minLevel":8,"maxLevel":12},{"speciesId":290,"weight":10,"minLevel":8,"maxLevel":12},{"speciesId":531,"weight":10,"minLevel":8,"maxLevel":12},{"speciesId":543,"weight":10,"minLevel":8,"maxLevel":12}]'::jsonb, 'butin-zone-palais-chaydeuvre', '{"type":"trainerDefeated","trainerId":"patineuse-charlotte"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-7-kalos', 'kalos', 6, 'Route 7', 'Le Chemin des Berges, qui longe la rivière jusqu’à la Cave Connecterre. L’air y sent le sucre et le parfum.', NULL, 'waters-edge', 800, true, '[]'::jsonb, '["poison","steel"]'::jsonb, 3, '[{"speciesId":682,"weight":12,"minLevel":9,"maxLevel":13},{"speciesId":684,"weight":12,"minLevel":9,"maxLevel":13},{"speciesId":669,"formId":110105,"weight":8,"minLevel":9,"maxLevel":13},{"speciesId":664,"formId":110282,"weight":6,"minLevel":9,"maxLevel":13},{"speciesId":580,"weight":14,"minLevel":9,"maxLevel":13},{"speciesId":453,"weight":10,"minLevel":9,"maxLevel":13},{"speciesId":315,"weight":10,"minLevel":9,"maxLevel":13},{"speciesId":313,"weight":8,"minLevel":9,"maxLevel":13},{"speciesId":314,"weight":8,"minLevel":9,"maxLevel":13},{"speciesId":187,"weight":10,"minLevel":9,"maxLevel":13},{"speciesId":670,"weight":2,"minLevel":19,"maxLevel":21}]'::jsonb, 'butin-zone-route-7-kalos', '{"type":"trainerDefeated","trainerId":"patineuse-charlotte"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"rain","weight":4},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'cave-connecterre', 'kalos', 7, 'Cave Connecterre', 'Un tunnel qui traverse la montagne entre Fort-Vanitas et Roche-sur-Gliffe. On l’appelle aussi l’Antre Nosferapti, et on comprend vite pourquoi.', NULL, 'cave', 950, true, '[]'::jsonb, '["fighting"]'::jsonb, 3, '[{"speciesId":41,"weight":20,"minLevel":10,"maxLevel":14},{"speciesId":293,"weight":18,"minLevel":10,"maxLevel":14},{"speciesId":307,"weight":16,"minLevel":10,"maxLevel":14},{"speciesId":74,"weight":14,"minLevel":10,"maxLevel":14},{"speciesId":527,"weight":12,"minLevel":10,"maxLevel":14},{"speciesId":659,"weight":10,"minLevel":10,"maxLevel":14},{"speciesId":294,"weight":3,"minLevel":20,"maxLevel":22}]'::jsonb, 'butin-zone-cave-connecterre', '{"type":"badgeCount","count":2,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-8-kalos', 'kalos', 8, 'Route 8', 'La Falaise Muraille : un chemin au bord du vide, puis une large plage de sable. À marée basse, les Opermine s’accrochent aux rochers.', NULL, 'waters-edge', 1000, true, '[]'::jsonb, '["rock","electric","ice"]'::jsonb, 3, '[{"speciesId":688,"weight":16,"minLevel":12,"maxLevel":16},{"speciesId":686,"weight":16,"minLevel":12,"maxLevel":16},{"speciesId":619,"weight":10,"minLevel":12,"maxLevel":16},{"speciesId":325,"weight":10,"minLevel":12,"maxLevel":16},{"speciesId":276,"weight":10,"minLevel":12,"maxLevel":16},{"speciesId":278,"weight":10,"minLevel":12,"maxLevel":16},{"speciesId":359,"weight":6,"minLevel":13,"maxLevel":16},{"speciesId":371,"weight":6,"minLevel":13,"maxLevel":16},{"speciesId":425,"weight":8,"minLevel":12,"maxLevel":16},{"speciesId":664,"formId":110278,"weight":6,"minLevel":12,"maxLevel":16}]'::jsonb, 'butin-zone-route-8-kalos', '{"type":"badgeCount","count":2,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"rain","weight":4},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'grotte-etincelante', 'kalos', 9, 'Grotte Étincelante', 'Une grotte tapissée de cristaux qui brillent dans le noir, au bout de la Piste Piquante. Les scientifiques de Roche-sur-Gliffe viennent y chercher des fossiles.', NULL, 'cave', 1050, true, '[]'::jsonb, '["fighting","ground","steel","water","grass"]'::jsonb, 3, '[{"speciesId":688,"weight":14,"minLevel":12,"maxLevel":16},{"speciesId":66,"weight":12,"minLevel":12,"maxLevel":16},{"speciesId":95,"weight":12,"minLevel":12,"maxLevel":16},{"speciesId":104,"weight":12,"minLevel":12,"maxLevel":16},{"speciesId":597,"weight":12,"minLevel":12,"maxLevel":16},{"speciesId":527,"weight":10,"minLevel":12,"maxLevel":16},{"speciesId":337,"weight":8,"minLevel":12,"maxLevel":16},{"speciesId":338,"weight":8,"minLevel":12,"maxLevel":16},{"speciesId":303,"weight":6,"minLevel":13,"maxLevel":17},{"speciesId":115,"weight":4,"minLevel":13,"maxLevel":17}]'::jsonb, 'butin-zone-grotte-etincelante', '{"type":"badgeCount","count":2,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-10-kalos', 'kalos', 10, 'Route 10', 'La Route Menhir, bordée de pierres dressées il y a des milliers d’années. Nul ne sait ce qui dort dessous, sauf peut-être la Team Flare.', NULL, 'rough-terrain', 1650, true, '[]'::jsonb, '["rock","electric","ice"]'::jsonb, 3, '[{"speciesId":701,"weight":8,"minLevel":16,"maxLevel":20},{"speciesId":667,"weight":12,"minLevel":16,"maxLevel":20},{"speciesId":228,"weight":14,"minLevel":16,"maxLevel":20},{"speciesId":309,"weight":14,"minLevel":16,"maxLevel":20},{"speciesId":209,"weight":12,"minLevel":16,"maxLevel":20},{"speciesId":587,"weight":10,"minLevel":16,"maxLevel":20},{"speciesId":622,"weight":10,"minLevel":16,"maxLevel":20},{"speciesId":561,"weight":8,"minLevel":16,"maxLevel":20},{"speciesId":193,"weight":8,"minLevel":16,"maxLevel":20},{"speciesId":133,"weight":4,"minLevel":16,"maxLevel":20},{"speciesId":664,"formId":110280,"weight":6,"minLevel":16,"maxLevel":20}]'::jsonb, 'butin-zone-route-10-kalos', '{"type":"badgeCount","count":3,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"sand","weight":3},{"weather":"sun","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-11-kalos', 'kalos', 11, 'Route 11', 'Le Chemin Miroir, clairsemé de cristaux sortis de la montagne. Des Dedenne y grignotent les fils des lignes électriques.', NULL, 'mountain', 1725, true, '[]'::jsonb, '["ground","psychic"]'::jsonb, 3, '[{"speciesId":702,"weight":12,"minLevel":16,"maxLevel":21},{"speciesId":29,"weight":12,"minLevel":16,"maxLevel":21},{"speciesId":32,"weight":12,"minLevel":16,"maxLevel":21},{"speciesId":396,"weight":12,"minLevel":16,"maxLevel":21},{"speciesId":433,"weight":10,"minLevel":16,"maxLevel":21},{"speciesId":434,"weight":10,"minLevel":16,"maxLevel":21},{"speciesId":296,"weight":10,"minLevel":16,"maxLevel":21},{"speciesId":538,"weight":6,"minLevel":17,"maxLevel":21},{"speciesId":539,"weight":6,"minLevel":17,"maxLevel":21},{"speciesId":670,"weight":3,"minLevel":19,"maxLevel":21}]'::jsonb, 'butin-zone-route-11-kalos', '{"type":"badgeCount","count":3,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sand","weight":2},{"weather":"hail","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'grotte-miroitante', 'kalos', 12, 'Grotte Miroitante', 'Une grotte aux parois si lisses qu’on s’y voit comme dans un miroir. On y perd vite son chemin, et parfois son reflet.', NULL, 'cave', 1800, true, '[]'::jsonb, '["bug","ghost","dark"]'::jsonb, 3, '[{"speciesId":703,"weight":12,"minLevel":18,"maxLevel":24},{"speciesId":524,"weight":14,"minLevel":18,"maxLevel":24},{"speciesId":527,"weight":12,"minLevel":18,"maxLevel":24},{"speciesId":597,"weight":12,"minLevel":18,"maxLevel":24},{"speciesId":302,"weight":10,"minLevel":18,"maxLevel":24},{"speciesId":439,"weight":10,"minLevel":18,"maxLevel":24},{"speciesId":577,"weight":10,"minLevel":18,"maxLevel":24},{"speciesId":433,"weight":8,"minLevel":18,"maxLevel":24},{"speciesId":525,"weight":3,"minLevel":25,"maxLevel":27}]'::jsonb, 'butin-zone-grotte-miroitante', '{"type":"badgeCount","count":3,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-12-kalos', 'kalos', 13, 'Route 12', 'Le Chemin Fourrage, au bord de la mer, où le Ranch Cabriolaine laisse ses troupeaux en liberté. On peut y monter à cru si l’on sait s’y prendre.', NULL, 'grassland', 1950, true, '[]'::jsonb, '["flying","rock","fire"]'::jsonb, 60, '[{"speciesId":672,"weight":14,"minLevel":22,"maxLevel":28},{"speciesId":179,"weight":12,"minLevel":22,"maxLevel":28},{"speciesId":128,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":241,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":102,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":417,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":214,"weight":5,"minLevel":22,"maxLevel":28},{"speciesId":127,"weight":5,"minLevel":22,"maxLevel":28},{"speciesId":664,"formId":110285,"weight":6,"minLevel":22,"maxLevel":28},{"speciesId":664,"formId":110284,"weight":6,"minLevel":22,"maxLevel":28},{"speciesId":673,"weight":3,"minLevel":32,"maxLevel":34}]'::jsonb, 'butin-zone-route-12-kalos', '{"type":"badgeCount","count":4,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-13-kalos', 'kalos', 14, 'Route 13', 'La Steppe d’Illumis, une étendue d’argile battue par le vent où tournent les éoliennes de la Centrale de Kalos. Les Galvaran s’y gorgent de soleil.', NULL, 'rough-terrain', 2025, true, '[]'::jsonb, '["water","grass","ice"]'::jsonb, 60, '[{"speciesId":694,"weight":18,"minLevel":22,"maxLevel":28},{"speciesId":328,"weight":14,"minLevel":22,"maxLevel":28},{"speciesId":50,"weight":12,"minLevel":22,"maxLevel":28},{"speciesId":322,"weight":12,"minLevel":22,"maxLevel":28},{"speciesId":449,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":443,"weight":4,"minLevel":22,"maxLevel":28},{"speciesId":551,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":664,"formId":110281,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":51,"weight":3,"minLevel":26,"maxLevel":28}]'::jsonb, 'butin-zone-route-13-kalos', '{"type":"badgeCount","count":4,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"sand","weight":3},{"weather":"sun","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'baie-azur', 'kalos', 15, 'Baie Azur', 'Une baie aux eaux claires au nord de Port Tempères. Il faut un Pokémon Eau pour gagner le large, où nagent les Venalgue et les Flingouste.', NULL, 'sea', 2100, true, '[{"type":"water","count":1}]'::jsonb, '["grass","electric"]'::jsonb, 60, '[{"speciesId":690,"weight":14,"minLevel":22,"maxLevel":28},{"speciesId":692,"weight":14,"minLevel":22,"maxLevel":28},{"speciesId":72,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":458,"weight":10,"minLevel":22,"maxLevel":28},{"speciesId":370,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":223,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":170,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":366,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":131,"weight":3,"minLevel":24,"maxLevel":28},{"speciesId":686,"weight":8,"minLevel":22,"maxLevel":28},{"speciesId":664,"formId":110286,"weight":6,"minLevel":22,"maxLevel":28}]'::jsonb, 'butin-zone-baie-azur', '{"type":"badgeCount","count":4,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"rain","weight":5}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-14-kalos', 'kalos', 16, 'Route 14', 'La Laie Romant-sous-Bois, un marécage à la végétation étouffante. Même en plein jour, on hésite à y poser le pied.', NULL, 'forest', 2750, true, '[]'::jsonb, '["flying","rock","fire"]'::jsonb, 60, '[{"speciesId":704,"weight":12,"minLevel":28,"maxLevel":34},{"speciesId":69,"weight":12,"minLevel":28,"maxLevel":34},{"speciesId":194,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":451,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":588,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":616,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":618,"weight":8,"minLevel":28,"maxLevel":34},{"speciesId":339,"weight":8,"minLevel":28,"maxLevel":34},{"speciesId":455,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":664,"formId":110287,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":664,"formId":110283,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":70,"weight":3,"minLevel":28,"maxLevel":34}]'::jsonb, 'butin-zone-route-14-kalos', '{"type":"badgeCount","count":5,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"rain","weight":3},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'hotel-desolation', 'kalos', 17, 'Route 16 et Hôtel Désolation', 'Le Chemin Tristesse et les ruines d’un hôtel jadis réputé. À la tombée de la nuit, des lanternes orange s’allument entre les arbres morts.', NULL, 'urban', 2800, true, '[]'::jsonb, '["flying","poison","bug","ghost","fire","ice","dark"]'::jsonb, 60, '[{"speciesId":710,"weight":12,"minLevel":28,"maxLevel":34},{"speciesId":710,"formId":10027,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":710,"formId":10028,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":710,"formId":10029,"weight":3,"minLevel":30,"maxLevel":34},{"speciesId":708,"weight":16,"minLevel":28,"maxLevel":34},{"speciesId":590,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":198,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":568,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":607,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":624,"weight":8,"minLevel":28,"maxLevel":34},{"speciesId":82,"weight":3,"minLevel":32,"maxLevel":34}]'::jsonb, 'butin-zone-hotel-desolation', '{"type":"badgeCount","count":5,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'caverne-gelee', 'kalos', 18, 'Caverne Gelée', 'Une caverne prise dans la glace, au nord de La Frescale. Les Grelaçon y dorment par dizaines, collés aux parois.', NULL, 'cave', 3150, true, '[]'::jsonb, '["fighting","rock","steel","fire"]'::jsonb, 60, '[{"speciesId":712,"weight":18,"minLevel":28,"maxLevel":38},{"speciesId":613,"weight":12,"minLevel":28,"maxLevel":38},{"speciesId":220,"weight":12,"minLevel":28,"maxLevel":38},{"speciesId":582,"weight":10,"minLevel":28,"maxLevel":38},{"speciesId":215,"weight":10,"minLevel":28,"maxLevel":38},{"speciesId":459,"weight":10,"minLevel":28,"maxLevel":38},{"speciesId":238,"weight":6,"minLevel":28,"maxLevel":38},{"speciesId":615,"weight":6,"minLevel":30,"maxLevel":38},{"speciesId":221,"weight":3,"minLevel":33,"maxLevel":38},{"speciesId":713,"weight":2,"minLevel":37,"maxLevel":40},{"speciesId":664,"formId":110271,"weight":6,"minLevel":28,"maxLevel":38},{"speciesId":664,"formId":110272,"weight":6,"minLevel":28,"maxLevel":38}]'::jsonb, 'butin-zone-caverne-gelee', '{"type":"badgeCount","count":6,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2},{"weather":"hail","weight":3}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'grotte-coda', 'kalos', 19, 'Grotte Coda', 'Une mine abandonnée au bout du Chemin des Gorges. Les mineurs l’ont fuie en jurant qu’un fantôme vert en gardait le fond.', NULL, 'cave', 3350, true, '[]'::jsonb, '["fighting","ground","steel","water","grass"]'::jsonb, 60, '[{"speciesId":714,"weight":14,"minLevel":32,"maxLevel":38},{"speciesId":27,"weight":10,"minLevel":32,"maxLevel":38},{"speciesId":74,"weight":10,"minLevel":32,"maxLevel":38},{"speciesId":304,"weight":10,"minLevel":32,"maxLevel":38},{"speciesId":632,"weight":10,"minLevel":32,"maxLevel":38},{"speciesId":595,"weight":10,"minLevel":32,"maxLevel":38},{"speciesId":246,"weight":4,"minLevel":32,"maxLevel":38},{"speciesId":213,"weight":6,"minLevel":32,"maxLevel":38},{"speciesId":28,"weight":3,"minLevel":32,"maxLevel":38},{"speciesId":75,"weight":3,"minLevel":32,"maxLevel":38}]'::jsonb, 'butin-zone-grotte-coda', '{"type":"badgeCount","count":7,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-19-kalos', 'kalos', 20, 'Route 19', 'Le Chemin du Val, où des ponts suspendus enjambent un marais sans fond. Les Mucuscule y laissent des traînées luisantes sur les planches.', NULL, 'waters-edge', 3400, true, '[]'::jsonb, '["ground","psychic"]'::jsonb, 60, '[{"speciesId":704,"weight":12,"minLevel":32,"maxLevel":42},{"speciesId":705,"weight":4,"minLevel":40,"maxLevel":42},{"speciesId":207,"weight":10,"minLevel":32,"maxLevel":42},{"speciesId":618,"weight":10,"minLevel":32,"maxLevel":42},{"speciesId":451,"weight":10,"minLevel":32,"maxLevel":42},{"speciesId":453,"weight":10,"minLevel":32,"maxLevel":42},{"speciesId":590,"weight":8,"minLevel":32,"maxLevel":42},{"speciesId":686,"weight":8,"minLevel":32,"maxLevel":42},{"speciesId":687,"weight":2,"minLevel":32,"maxLevel":42},{"speciesId":195,"weight":3,"minLevel":32,"maxLevel":42},{"speciesId":664,"formId":110279,"weight":6,"minLevel":32,"maxLevel":42}]'::jsonb, 'butin-zone-route-19-kalos', '{"type":"badgeCount","count":7,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":5},{"weather":"rain","weight":4},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-victoire-kalos', 'kalos', 21, 'Route Victoire de Kalos', 'Le chemin de montagne qui mène à la Ligue Pokémon de Kalos, entre ponts brisés et vieilles ruines. Même les dresseurs les plus endurcis y reprennent leur souffle.', NULL, 'cave', 3600, true, '[]'::jsonb, '["ice","dragon","fairy"]'::jsonb, 60, '[{"speciesId":714,"weight":10,"minLevel":36,"maxLevel":42},{"speciesId":524,"weight":10,"minLevel":36,"maxLevel":42},{"speciesId":108,"weight":8,"minLevel":36,"maxLevel":42},{"speciesId":532,"weight":8,"minLevel":36,"maxLevel":42},{"speciesId":621,"weight":6,"minLevel":36,"maxLevel":42},{"speciesId":227,"weight":6,"minLevel":36,"maxLevel":42},{"speciesId":633,"weight":3,"minLevel":36,"maxLevel":42},{"speciesId":688,"weight":10,"minLevel":36,"maxLevel":42},{"speciesId":533,"weight":3,"minLevel":36,"maxLevel":42},{"speciesId":715,"weight":2,"minLevel":48,"maxLevel":50}]'::jsonb, 'butin-zone-route-victoire-kalos', '{"type":"badgeCount","count":8,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'route-21-kalos', 'kalos', 22, 'Route 21', 'Le Chemin Final, dernière halte avant la Route Victoire. Des champs de fleurs où des dresseurs venus de partout mesurent leurs équipes.', NULL, 'grassland', 3650, true, '[]'::jsonb, '["fighting"]'::jsonb, 60, '[{"speciesId":123,"weight":8,"minLevel":40,"maxLevel":46},{"speciesId":216,"weight":10,"minLevel":40,"maxLevel":46},{"speciesId":327,"weight":10,"minLevel":40,"maxLevel":46},{"speciesId":333,"weight":10,"minLevel":40,"maxLevel":46},{"speciesId":147,"weight":4,"minLevel":40,"maxLevel":46},{"speciesId":674,"weight":10,"minLevel":40,"maxLevel":46},{"speciesId":675,"weight":2,"minLevel":40,"maxLevel":46},{"speciesId":701,"weight":6,"minLevel":40,"maxLevel":46},{"speciesId":660,"weight":3,"minLevel":40,"maxLevel":46},{"speciesId":667,"weight":8,"minLevel":40,"maxLevel":46},{"speciesId":676,"weight":8,"minLevel":40,"maxLevel":46},{"speciesId":664,"formId":110275,"weight":6,"minLevel":40,"maxLevel":46}]'::jsonb, 'butin-zone-route-21-kalos', '{"type":"badgeCount","count":8,"regionId":"kalos"}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'labo-platane', 'kalos', 23, 'Labo du Prof. Platane', 'Le laboratoire du Prof. Platane, au cœur d’Illumis, où il confie Marisson, Feunnec et Grenousse aux jeunes dresseurs. Les salons de toilettage du quartier y envoient leurs Couafarel.', NULL, 'urban', 1850, true, '[]'::jsonb, '["fighting"]'::jsonb, 240, '[{"speciesId":659,"weight":18,"minLevel":14,"maxLevel":18},{"speciesId":661,"weight":18,"minLevel":14,"maxLevel":18},{"speciesId":672,"weight":14,"minLevel":14,"maxLevel":18},{"speciesId":667,"weight":12,"minLevel":14,"maxLevel":18},{"speciesId":676,"formId":110115,"weight":6,"minLevel":14,"maxLevel":18},{"speciesId":676,"formId":110116,"weight":6,"minLevel":14,"maxLevel":18},{"speciesId":676,"formId":110117,"weight":6,"minLevel":14,"maxLevel":18},{"speciesId":664,"formId":110277,"weight":6,"minLevel":14,"maxLevel":18},{"speciesId":650,"weight":3,"minLevel":10,"maxLevel":12},{"speciesId":653,"weight":3,"minLevel":10,"maxLevel":12},{"speciesId":656,"weight":3,"minLevel":10,"maxLevel":12}]'::jsonb, 'butin-zone-labo-platane', '{"type":"allOf","conditions":[{"type":"badgeCount","count":2,"regionId":"kalos"},{"type":"regionDexPercent","regionId":"kalos","percent":20}]}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"rain","weight":2},{"weather":"sun","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "zones" SET "order" = 24
WHERE "id" = 'tour-maitrise' AND "order" IS NOT DISTINCT FROM 1;--> statement-breakpoint
UPDATE "zones" SET "description" = 'La tour de Yantreizh, berceau de la Méga-Évolution, isolée à marée haute. Ses gardiens n’ouvrent qu’à ceux qu’accompagne un Pokémon Combat.'
WHERE "id" = 'tour-maitrise' AND "description" IS NOT DISTINCT FROM 'La tour de Yantreizh, berceau de la Méga-Évolution. On y croise, très rarement, des Pokémon méga-évolués.';--> statement-breakpoint
UPDATE "zones" SET "min_power" = 2025
WHERE "id" = 'tour-maitrise' AND "min_power" IS NOT DISTINCT FROM 3200;--> statement-breakpoint
UPDATE "zones" SET "required_types" = '[{"type":"fighting","count":1}]'::jsonb
WHERE "id" = 'tour-maitrise' AND "required_types" IS NOT DISTINCT FROM '[]'::jsonb;--> statement-breakpoint
UPDATE "zones" SET "min_duration_minutes" = 240
WHERE "id" = 'tour-maitrise' AND "min_duration_minutes" IS NOT DISTINCT FROM 3;--> statement-breakpoint
UPDATE "zones" SET "encounters" = '[{"speciesId":447,"weight":10,"minLevel":18,"maxLevel":22},{"speciesId":619,"weight":14,"minLevel":18,"maxLevel":22},{"speciesId":307,"weight":14,"minLevel":18,"maxLevel":22},{"speciesId":679,"weight":12,"minLevel":18,"maxLevel":22},{"speciesId":309,"weight":12,"minLevel":18,"maxLevel":22},{"speciesId":280,"weight":10,"minLevel":18,"maxLevel":22},{"speciesId":228,"weight":10,"minLevel":18,"maxLevel":22},{"speciesId":680,"weight":2,"minLevel":35,"maxLevel":37}]'::jsonb
WHERE "id" = 'tour-maitrise' AND "encounters" IS NOT DISTINCT FROM '[{"speciesId":447,"weight":25,"minLevel":30,"maxLevel":35},{"speciesId":280,"weight":20,"minLevel":30,"maxLevel":35},{"speciesId":309,"weight":20,"minLevel":30,"maxLevel":35},{"speciesId":228,"weight":15,"minLevel":30,"maxLevel":35},{"speciesId":448,"formId":10059,"weight":2,"minLevel":45,"maxLevel":50},{"speciesId":282,"formId":10051,"weight":1,"minLevel":45,"maxLevel":50},{"speciesId":475,"formId":10068,"weight":1,"minLevel":45,"maxLevel":50},{"speciesId":310,"formId":10055,"weight":1,"minLevel":45,"maxLevel":50},{"speciesId":229,"formId":10048,"weight":1,"minLevel":45,"maxLevel":50},{"speciesId":359,"formId":10057,"weight":1,"minLevel":45,"maxLevel":50}]'::jsonb;--> statement-breakpoint
UPDATE "zones" SET "unlock" = '{"type":"allOf","conditions":[{"type":"badgeCount","count":3,"regionId":"kalos"},{"type":"regionDexPercent","regionId":"kalos","percent":30}]}'::jsonb
WHERE "id" = 'tour-maitrise' AND "unlock" IS NOT DISTINCT FROM '{"type":"trainerDefeated","trainerId":"violette"}'::jsonb;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'usine-poke-balls', 'kalos', 25, 'Usine de Poké Balls', 'L’usine qui fabrique toutes les Poké Balls de Kalos, au nord de Romant-sous-Bois. Il faut un Pokémon Acier pour circuler entre les machines ; un papillon aux couleurs d’une Ball s’y serait installé.', NULL, 'urban', 2500, true, '[{"type":"steel","count":1}]'::jsonb, '["fighting","ground","fire"]'::jsonb, 240, '[{"speciesId":100,"weight":14,"minLevel":20,"maxLevel":26},{"speciesId":81,"weight":14,"minLevel":20,"maxLevel":26},{"speciesId":599,"weight":12,"minLevel":20,"maxLevel":26},{"speciesId":590,"weight":12,"minLevel":20,"maxLevel":26},{"speciesId":702,"weight":8,"minLevel":20,"maxLevel":26},{"speciesId":679,"weight":10,"minLevel":20,"maxLevel":26},{"speciesId":568,"weight":10,"minLevel":20,"maxLevel":26},{"speciesId":600,"weight":3,"minLevel":38,"maxLevel":40},{"speciesId":664,"formId":110289,"weight":3,"minLevel":20,"maxLevel":26}]'::jsonb, 'butin-zone-usine-poke-balls', '{"type":"allOf","conditions":[{"type":"badgeCount","count":3,"regionId":"kalos"},{"type":"trainerDefeated","trainerId":"sbire-flare-cromlach"}]}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'village-pokemon', 'kalos', 26, 'Village Pokémon', 'Un refuge caché au bout du Bois du Dédale, où des Pokémon maltraités vivent loin des hommes. Les plus curieux s’approchent, à condition de ne pas faire de bruit.', NULL, 'forest', 3250, true, '[]'::jsonb, '["fighting"]'::jsonb, 240, '[{"speciesId":39,"weight":12,"minLevel":28,"maxLevel":34},{"speciesId":163,"weight":12,"minLevel":28,"maxLevel":34},{"speciesId":574,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":353,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":270,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":590,"weight":10,"minLevel":28,"maxLevel":34},{"speciesId":132,"weight":4,"minLevel":30,"maxLevel":34},{"speciesId":703,"weight":6,"minLevel":28,"maxLevel":34},{"speciesId":676,"formId":110118,"weight":4,"minLevel":28,"maxLevel":34},{"speciesId":676,"formId":110122,"weight":4,"minLevel":28,"maxLevel":34},{"speciesId":676,"formId":110123,"weight":4,"minLevel":28,"maxLevel":34},{"speciesId":664,"formId":110288,"weight":3,"minLevel":28,"maxLevel":34}]'::jsonb, 'butin-zone-village-pokemon', '{"type":"allOf","conditions":[{"type":"badgeCount","count":5,"regionId":"kalos"},{"type":"regionDexPercent","regionId":"kalos","percent":40}]}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"rain","weight":3},{"weather":"sun","weight":1}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'repaire-team-flare', 'kalos', 27, 'Repaire Team Flare', 'La base secrète creusée sous les menhirs de Cromlac’h, autour de l’Arme Suprême. Lysandre, le chef de la Team Flare, y attendrait encore celui qui a ruiné son monde parfait.', NULL, 'urban', 5000, true, '[]'::jsonb, '["fighting","bug","fairy"]'::jsonb, 240, '[{"speciesId":228,"weight":10,"minLevel":45,"maxLevel":52},{"speciesId":318,"weight":10,"minLevel":45,"maxLevel":52},{"speciesId":451,"weight":10,"minLevel":45,"maxLevel":52},{"speciesId":686,"weight":10,"minLevel":45,"maxLevel":52},{"speciesId":624,"weight":10,"minLevel":45,"maxLevel":52},{"speciesId":693,"weight":3,"minLevel":45,"maxLevel":52},{"speciesId":229,"weight":3,"minLevel":45,"maxLevel":52},{"speciesId":633,"weight":3,"minLevel":45,"maxLevel":52}]'::jsonb, 'butin-zone-repaire-team-flare', '{"type":"allOf","conditions":[{"type":"trainerDefeated","trainerId":"maitre-dianthea"},{"type":"regionDexPercent","regionId":"kalos","percent":60}]}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"rain","weight":2},{"weather":"sun","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'royaume-des-diamants', 'kalos', 28, 'Royaume des Diamants', 'Un royaume souterrain où tout est taillé dans le cristal. Le grand diamant qui l’éclaire s’éteint peu à peu, et ses habitants s’inquiètent.', NULL, 'cave', 4000, true, '[]'::jsonb, '["fighting","ground","steel","water","grass"]'::jsonb, 240, '[{"speciesId":703,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":302,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":524,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":688,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":577,"weight":8,"minLevel":45,"maxLevel":50},{"speciesId":439,"weight":6,"minLevel":45,"maxLevel":50}]'::jsonb, 'butin-zone-royaume-des-diamants', '{"type":"questStepsDone","questId":"diancie","count":2}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'chambre-neant', 'kalos', 29, 'Chambre Néant', 'Une grotte cachée derrière la cascade de la Route 22, un vide où rien n’est censé pouvoir exister. Des anneaux d’or y apparaissent, puis disparaissent.', NULL, 'cave', 4000, true, '[]'::jsonb, '["ghost","dark"]'::jsonb, 240, '[{"speciesId":677,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":353,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":605,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":562,"weight":10,"minLevel":45,"maxLevel":50},{"speciesId":622,"weight":8,"minLevel":45,"maxLevel":50},{"speciesId":63,"weight":4,"minLevel":45,"maxLevel":50}]'::jsonb, 'butin-zone-chambre-neant', '{"type":"questStepsDone","questId":"hoopa","count":2}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'vallee-des-geysers', 'kalos', 30, 'Vallée des Geysers', 'Une vallée noyée de vapeur, oubliée des cartes, au-delà de la Route 13. Les explosions qu’on y entend ne viendraient pas toutes des geysers.', NULL, 'mountain', 4500, true, '[]'::jsonb, '["ground","rock","water"]'::jsonb, 240, '[{"speciesId":218,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":322,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":692,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":607,"weight":8,"minLevel":46,"maxLevel":52},{"speciesId":667,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":324,"weight":6,"minLevel":46,"maxLevel":52}]'::jsonb, 'butin-zone-vallee-des-geysers', '{"type":"questStepsDone","questId":"volcanion","count":2}'::jsonb, 25, '[{"weather":"clear","weight":6},{"weather":"sand","weight":2},{"weather":"sun","weight":2},{"weather":"rain","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "zones" ("content_version_id", "id", "region_id", "order", "name", "description", "image", "habitat", "min_power", "enabled", "required_types", "affinity_types", "min_duration_minutes", "encounters", "loot_table_id", "unlock", "weather_change_chance", "weathers", "special_encounters")
SELECT r."content_version_id", 'fond-grotte-coda', 'kalos', 31, 'Fond de la Grotte Coda', 'Les galeries les plus profondes de la Grotte Coda, où luisent des milliers de petites lumières vertes. Quelque chose y veille sur l’équilibre de Kalos.', NULL, 'cave', 4500, true, '[]'::jsonb, '["ice","dragon","fairy"]'::jsonb, 240, '[{"speciesId":714,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":621,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":246,"weight":6,"minLevel":46,"maxLevel":52},{"speciesId":632,"weight":10,"minLevel":46,"maxLevel":52},{"speciesId":443,"weight":6,"minLevel":46,"maxLevel":52},{"speciesId":704,"weight":8,"minLevel":46,"maxLevel":52}]'::jsonb, 'butin-zone-fond-grotte-coda', '{"type":"questStepsDone","questId":"zygarde","count":2}'::jsonb, 25, '[{"weather":"clear","weight":8},{"weather":"sand","weight":2}]'::jsonb, '[]'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'gamin-gabin', 'kalos', 'route-2-kalos', 0, 'Gabin', 'Gamin', '/api/sprites/trainers/youngster-gen6.png', '[{"speciesId":661,"level":5,"iv":null,"nature":null},{"speciesId":659,"level":5,"iv":null,"nature":null}]'::jsonb, 120, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 120, NULL, 0, NULL, true, NULL, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'fillette-manon', 'kalos', 'foret-de-neuvartault', 1, 'Manon', 'Fillette', '/api/sprites/trainers/lass-gen6.png', '[{"speciesId":664,"level":6,"iv":null,"nature":null},{"speciesId":511,"level":6,"iv":null,"nature":null},{"speciesId":25,"level":7,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 225, NULL, 0, NULL, true, NULL, true, '{"type":"regionDexPercent","regionId":"kalos","percent":3}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'patineur-enzo', 'kalos', 'route-3-kalos', 2, 'Enzo', 'Roller Skateur', '/api/sprites/trainers/rollerskater.png', '[{"speciesId":659,"level":8,"iv":null,"nature":null},{"speciesId":399,"level":8,"iv":null,"nature":null},{"speciesId":667,"level":11,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 300, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"fillette-manon"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "trainers" SET "order" = 3
WHERE "id" = 'violette' AND "order" IS NOT DISTINCT FROM 0;--> statement-breakpoint
UPDATE "trainers" SET "team" = '[{"speciesId":165,"level":11,"iv":null,"nature":null},{"speciesId":283,"level":11,"iv":null,"nature":null},{"speciesId":666,"level":13,"iv":null,"nature":null}]'::jsonb
WHERE "id" = 'violette' AND "team" IS NOT DISTINCT FROM '[{"speciesId":283,"level":23,"iv":null,"nature":null},{"speciesId":666,"formId":110087,"level":26,"iv":null,"nature":null}]'::jsonb;--> statement-breakpoint
UPDATE "trainers" SET "time_limit_seconds" = 150
WHERE "id" = 'violette' AND "time_limit_seconds" IS NOT DISTINCT FROM 120;--> statement-breakpoint
UPDATE "trainers" SET "rules" = '{"teamSize":3,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb
WHERE "id" = 'violette' AND "rules" IS NOT DISTINCT FROM '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb;--> statement-breakpoint
UPDATE "trainers" SET "money" = 2250
WHERE "id" = 'violette' AND "money" IS NOT DISTINCT FROM 6000;--> statement-breakpoint
UPDATE "trainers" SET "unlock" = '{"type":"trainerDefeated","trainerId":"patineur-enzo"}'::jsonb
WHERE "id" = 'violette' AND "unlock" IS NOT DISTINCT FROM '{"type":"regionDexPercent","regionId":"kalos","percent":5}'::jsonb;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'jardinier-honore', 'kalos', 'route-4-kalos', 4, 'Honoré', 'Jardinier', '/api/sprites/trainers/gardener.png', '[{"speciesId":406,"level":12,"iv":null,"nature":null},{"speciesId":415,"level":13,"iv":null,"nature":null},{"speciesId":669,"level":14,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 450, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":1,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'patineuse-charlotte', 'kalos', 'route-5-kalos', 5, 'Charlotte', 'Roller Skateuse', '/api/sprites/trainers/rollerskaterf.png', '[{"speciesId":672,"level":14,"iv":null,"nature":null},{"speciesId":676,"level":14,"iv":null,"nature":null},{"speciesId":674,"level":15,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 540, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"jardinier-honore"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'serveur-barnabe', 'kalos', 'palais-chaydeuvre', 6, 'Barnabé', 'Garçon de café', '/api/sprites/trainers/garcon.png', '[{"speciesId":677,"level":15,"iv":null,"nature":null},{"speciesId":43,"level":16,"iv":null,"nature":null},{"speciesId":679,"level":17,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 675, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"patineuse-charlotte"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'lino', 'kalos', NULL, 7, 'Lino', 'Champion d’arène', '/api/sprites/trainers/grant.png', '[{"speciesId":688,"level":18,"iv":null,"nature":null},{"speciesId":698,"level":18,"iv":null,"nature":null},{"speciesId":696,"level":20,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":3,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2700, NULL, 0, '{"name":"Badge Mur","image":"/badges/44.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"serveur-barnabe"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'montagnard-ferdinand', 'kalos', 'cave-connecterre', 8, 'Ferdinand', 'Montagnard', '/api/sprites/trainers/hiker-gen6.png', '[{"speciesId":74,"level":19,"iv":null,"nature":null},{"speciesId":293,"level":20,"iv":null,"nature":null},{"speciesId":307,"level":20,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 750, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":2,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'nageuse-coralie', 'kalos', 'route-8-kalos', 9, 'Coralie', 'Nageuse', '/api/sprites/trainers/swimmerf-gen6.png', '[{"speciesId":688,"level":20,"iv":null,"nature":null},{"speciesId":325,"level":20,"iv":null,"nature":null},{"speciesId":686,"level":21,"iv":null,"nature":null}]'::jsonb, 150, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 825, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"montagnard-ferdinand"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'sbire-flare-etincelante', 'kalos', 'grotte-etincelante', 10, 'Sbire', 'Team Flare', '/api/sprites/trainers/flaregrunt.png', '[{"speciesId":228,"level":21,"iv":null,"nature":null},{"speciesId":41,"level":21,"iv":null,"nature":null},{"speciesId":318,"level":21,"iv":null,"nature":null},{"speciesId":451,"level":22,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 900, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"nageuse-coralie"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
UPDATE "trainers" SET "zone_id" = NULL
WHERE "id" = 'cornelia' AND "zone_id" IS NOT DISTINCT FROM 'tour-maitrise';--> statement-breakpoint
UPDATE "trainers" SET "order" = 11
WHERE "id" = 'cornelia' AND "order" IS NOT DISTINCT FROM 1;--> statement-breakpoint
UPDATE "trainers" SET "trainer_class" = 'Championne d’arène'
WHERE "id" = 'cornelia' AND "trainer_class" IS NOT DISTINCT FROM 'Maîtresse de la Méga-Évolution';--> statement-breakpoint
UPDATE "trainers" SET "team" = '[{"speciesId":619,"level":23,"iv":null,"nature":null},{"speciesId":307,"level":24,"iv":null,"nature":null},{"speciesId":701,"level":27,"iv":null,"nature":null}]'::jsonb
WHERE "id" = 'cornelia' AND "team" IS NOT DISTINCT FROM '[{"speciesId":68,"level":48,"iv":null,"nature":null},{"speciesId":701,"level":48,"iv":null,"nature":null},{"speciesId":448,"formId":10059,"level":52,"iv":null,"nature":null}]'::jsonb;--> statement-breakpoint
UPDATE "trainers" SET "rules" = '{"teamSize":3,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb
WHERE "id" = 'cornelia' AND "rules" IS NOT DISTINCT FROM '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb;--> statement-breakpoint
UPDATE "trainers" SET "money" = 3600
WHERE "id" = 'cornelia' AND "money" IS NOT DISTINCT FROM 22500;--> statement-breakpoint
UPDATE "trainers" SET "unlock" = '{"type":"trainerDefeated","trainerId":"sbire-flare-etincelante"}'::jsonb
WHERE "id" = 'cornelia' AND "unlock" IS NOT DISTINCT FROM '{"type":"trainerDefeated","trainerId":"violette"}'::jsonb;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'sbire-flare-cromlach', 'kalos', 'route-10-kalos', 12, 'Sbire', 'Team Flare', '/api/sprites/trainers/flaregruntf.png', '[{"speciesId":228,"level":24,"iv":null,"nature":null},{"speciesId":309,"level":24,"iv":null,"nature":null},{"speciesId":434,"level":26,"iv":null,"nature":null},{"speciesId":686,"level":26,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 1350, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":3,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'conteuse-sidonie', 'kalos', 'route-11-kalos', 13, 'Sidonie', 'Fillette de Conte', '/api/sprites/trainers/fairytalegirl.png', '[{"speciesId":702,"level":25,"iv":null,"nature":null},{"speciesId":209,"level":25,"iv":null,"nature":null},{"speciesId":303,"level":26,"iv":null,"nature":null},{"speciesId":670,"level":26,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 1440, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"sbire-flare-cromlach"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'topdresseur-aurelien', 'kalos', 'grotte-miroitante', 14, 'Aurélien', 'Topdresseur', '/api/sprites/trainers/acetrainer-gen6.png', '[{"speciesId":703,"level":26,"iv":null,"nature":null},{"speciesId":302,"level":26,"iv":null,"nature":null},{"speciesId":525,"level":27,"iv":null,"nature":null},{"speciesId":678,"level":27,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 1530, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"conteuse-sidonie"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'amaro', 'kalos', NULL, 15, 'Amaro', 'Champion d’arène', '/api/sprites/trainers/ramos.png', '[{"speciesId":189,"level":27,"iv":null,"nature":null},{"speciesId":70,"level":27,"iv":null,"nature":null},{"speciesId":357,"level":29,"iv":null,"nature":null},{"speciesId":673,"level":32,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":4,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 4050, NULL, 0, '{"name":"Badge Végétal","image":"/badges/46.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"topdresseur-aurelien"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'eleveur-marceau', 'kalos', 'route-12-kalos', 16, 'Marceau', 'Éleveur', '/api/sprites/trainers/pokemonbreeder-gen6.png', '[{"speciesId":128,"level":31,"iv":null,"nature":null},{"speciesId":241,"level":31,"iv":null,"nature":null},{"speciesId":417,"level":32,"iv":null,"nature":null},{"speciesId":673,"level":33,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 1950, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":4,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'ouvrier-gustave', 'kalos', 'route-13-kalos', 17, 'Gustave', 'Ouvrier', '/api/sprites/trainers/worker-gen6.png', '[{"speciesId":694,"level":32,"iv":null,"nature":null},{"speciesId":328,"level":32,"iv":null,"nature":null},{"speciesId":75,"level":33,"iv":null,"nature":null},{"speciesId":51,"level":34,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2040, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"eleveur-marceau"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'pecheur-yannick', 'kalos', 'baie-azur', 18, 'Yannick', 'Pêcheur', '/api/sprites/trainers/fisherman-gen6.png', '[{"speciesId":690,"level":33,"iv":null,"nature":null},{"speciesId":692,"level":33,"iv":null,"nature":null},{"speciesId":171,"level":34,"iv":null,"nature":null},{"speciesId":130,"level":34,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2160, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"ouvrier-gustave"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'lem', 'kalos', NULL, 19, 'Lem', 'Champion d’arène', '/api/sprites/trainers/clemont.png', '[{"speciesId":587,"level":35,"iv":null,"nature":null},{"speciesId":82,"level":35,"iv":null,"nature":null},{"speciesId":702,"level":37,"iv":null,"nature":null},{"speciesId":695,"level":39,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":4,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 5100, NULL, 0, '{"name":"Badge Tension","image":"/badges/47.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"pecheur-yannick"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'mystimaniac-hermine', 'kalos', 'route-14-kalos', 20, 'Hermine', 'Mystimaniac', '/api/sprites/trainers/hexmaniac-gen6.png', '[{"speciesId":704,"level":36,"iv":null,"nature":null},{"speciesId":616,"level":36,"iv":null,"nature":null},{"speciesId":454,"level":37,"iv":null,"nature":null},{"speciesId":93,"level":38,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2400, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":5,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'punkette-roxane', 'kalos', 'hotel-desolation', 21, 'Roxane', 'Vaurienne', '/api/sprites/trainers/punkgirl.png', '[{"speciesId":568,"level":37,"iv":null,"nature":null},{"speciesId":302,"level":37,"iv":null,"nature":null},{"speciesId":435,"level":38,"iv":null,"nature":null},{"speciesId":711,"level":39,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2520, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"mystimaniac-hermine"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'veteran-honorin', 'kalos', 'route-14-kalos', 22, 'Honorin', 'Vétéran', '/api/sprites/trainers/veteran-gen6.png', '[{"speciesId":195,"level":38,"iv":null,"nature":null},{"speciesId":687,"level":38,"iv":null,"nature":null},{"speciesId":455,"level":39,"iv":null,"nature":null},{"speciesId":668,"level":39,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2640, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"punkette-roxane"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'valeriane', 'kalos', NULL, 23, 'Valériane', 'Championne d’arène', '/api/sprites/trainers/valerie.png', '[{"speciesId":303,"level":40,"iv":18,"nature":null},{"speciesId":122,"level":41,"iv":18,"nature":null},{"speciesId":683,"level":41,"iv":18,"nature":null},{"speciesId":700,"level":45,"iv":18,"nature":null}]'::jsonb, 180, '{"teamSize":4,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 5850, NULL, 0, '{"name":"Badge Nymphe","image":"/badges/48.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"veteran-honorin"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'sbire-flare-gelee', 'kalos', 'caverne-gelee', 24, 'Sbire', 'Team Flare', '/api/sprites/trainers/flaregrunt.png', '[{"speciesId":229,"level":40,"iv":null,"nature":null},{"speciesId":169,"level":40,"iv":null,"nature":null},{"speciesId":319,"level":41,"iv":null,"nature":null},{"speciesId":687,"level":41,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2700, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":6,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'artiste-celestin', 'kalos', 'caverne-gelee', 25, 'Célestin', 'Peintre', '/api/sprites/trainers/artist-gen6.png', '[{"speciesId":124,"level":41,"iv":null,"nature":null},{"speciesId":235,"level":42,"iv":null,"nature":null},{"speciesId":221,"level":42,"iv":null,"nature":null},{"speciesId":713,"level":42,"iv":null,"nature":null}]'::jsonb, 180, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2850, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"sbire-flare-gelee"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'topdresseuse-apolline', 'kalos', 'caverne-gelee', 26, 'Apolline', 'Topdresseuse', '/api/sprites/trainers/acetrainerf-gen6.png', '[{"speciesId":668,"level":42,"iv":null,"nature":null},{"speciesId":695,"level":42,"iv":null,"nature":null},{"speciesId":680,"level":43,"iv":null,"nature":null},{"speciesId":461,"level":43,"iv":null,"nature":null},{"speciesId":713,"level":43,"iv":null,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 2970, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"artiste-celestin"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'astera', 'kalos', NULL, 27, 'Astera', 'Championne d’arène', '/api/sprites/trainers/olympia.png', '[{"speciesId":561,"level":43,"iv":20,"nature":null},{"speciesId":199,"level":44,"iv":20,"nature":null},{"speciesId":576,"level":44,"iv":20,"nature":null},{"speciesId":687,"level":45,"iv":20,"nature":null},{"speciesId":678,"level":47,"iv":20,"nature":null}]'::jsonb, 210, '{"teamSize":5,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 6000, NULL, 0, '{"name":"Badge Psychisme","image":"/badges/49.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"topdresseuse-apolline"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'sbire-flare-coda', 'kalos', 'grotte-coda', 28, 'Sbire', 'Team Flare', '/api/sprites/trainers/flaregruntf.png', '[{"speciesId":229,"level":43,"iv":null,"nature":null},{"speciesId":207,"level":43,"iv":null,"nature":null},{"speciesId":452,"level":44,"iv":null,"nature":null},{"speciesId":689,"level":45,"iv":null,"nature":null},{"speciesId":691,"level":45,"iv":null,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 3300, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":7,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'pilote-celestine', 'kalos', 'route-19-kalos', 29, 'Célestine', 'Dresseuse aérienne', '/api/sprites/trainers/skytrainerf.png', '[{"speciesId":227,"level":45,"iv":null,"nature":null},{"speciesId":663,"level":45,"iv":null,"nature":null},{"speciesId":561,"level":46,"iv":null,"nature":null},{"speciesId":701,"level":46,"iv":null,"nature":null},{"speciesId":715,"level":48,"iv":null,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 3420, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"sbire-flare-coda"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'topdresseur-raphael', 'kalos', 'route-19-kalos', 30, 'Raphaël', 'Topdresseur', '/api/sprites/trainers/acetrainer-gen6.png', '[{"speciesId":675,"level":46,"iv":null,"nature":null},{"speciesId":660,"level":46,"iv":null,"nature":null},{"speciesId":693,"level":47,"iv":null,"nature":null},{"speciesId":705,"level":47,"iv":null,"nature":null},{"speciesId":663,"level":47,"iv":null,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 3540, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"pilote-celestine"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'urup', 'kalos', NULL, 31, 'Urup', 'Champion d’arène', '/api/sprites/trainers/wulfric.png', '[{"speciesId":460,"level":48,"iv":25,"nature":null},{"speciesId":124,"level":48,"iv":25,"nature":null},{"speciesId":615,"level":48,"iv":25,"nature":null},{"speciesId":699,"level":49,"iv":25,"nature":null},{"speciesId":713,"level":52,"iv":25,"nature":null}]'::jsonb, 210, '{"teamSize":5,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 6600, NULL, 0, '{"name":"Badge Iceberg","image":"/badges/50.png"}'::jsonb, false, NULL, true, '{"type":"trainerDefeated","trainerId":"topdresseur-raphael"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'topdresseuse-clemence', 'kalos', 'route-victoire-kalos', 32, 'Clémence', 'Topdresseuse', '/api/sprites/trainers/acetrainerf-gen6xy.png', '[{"speciesId":655,"level":52,"iv":20,"nature":null},{"speciesId":700,"level":52,"iv":20,"nature":null},{"speciesId":683,"level":51,"iv":20,"nature":null},{"speciesId":695,"level":52,"iv":20,"nature":null},{"speciesId":678,"level":51,"iv":20,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 5250, NULL, 0, NULL, true, NULL, true, '{"type":"badgeCount","count":8,"regionId":"kalos"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'vedette-maxence', 'kalos', 'route-victoire-kalos', 33, 'Maxence', 'Dresseur Prometteur', '/api/sprites/trainers/risingstar.png', '[{"speciesId":652,"level":53,"iv":20,"nature":null},{"speciesId":658,"level":53,"iv":20,"nature":null},{"speciesId":668,"level":53,"iv":20,"nature":null},{"speciesId":697,"level":53,"iv":20,"nature":null},{"speciesId":663,"level":54,"iv":20,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 5400, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"topdresseuse-clemence"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'veterane-solange', 'kalos', 'route-victoire-kalos', 34, 'Solange', 'Vétérane', '/api/sprites/trainers/veteranf-gen6.png', '[{"speciesId":699,"level":54,"iv":20,"nature":null},{"speciesId":711,"level":54,"iv":20,"nature":null},{"speciesId":691,"level":54,"iv":20,"nature":null},{"speciesId":681,"level":54,"iv":20,"nature":null},{"speciesId":715,"level":55,"iv":20,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 5550, NULL, 0, NULL, true, NULL, true, '{"type":"trainerDefeated","trainerId":"vedette-maxence"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'malva', 'kalos', NULL, 35, 'Malva', 'Conseil 4', '/api/sprites/trainers/malva.png', '[{"speciesId":668,"level":60,"iv":25,"nature":null},{"speciesId":324,"level":61,"iv":25,"nature":null},{"speciesId":229,"level":61,"iv":25,"nature":null},{"speciesId":609,"level":61,"iv":25,"nature":null},{"speciesId":663,"level":63,"iv":25,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 10500, NULL, 0, NULL, false, NULL, true, '{"type":"allOf","conditions":[{"type":"badgeCount","count":8,"regionId":"kalos"},{"type":"trainerDefeated","trainerId":"veterane-solange"}]}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'narcisse', 'kalos', NULL, 36, 'Narcisse', 'Conseil 4', '/api/sprites/trainers/siebold.png', '[{"speciesId":693,"level":61,"iv":25,"nature":null},{"speciesId":121,"level":62,"iv":25,"nature":null},{"speciesId":171,"level":63,"iv":25,"nature":null},{"speciesId":130,"level":64,"iv":25,"nature":null},{"speciesId":689,"level":65,"iv":25,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 10500, NULL, 0, NULL, false, NULL, true, '{"type":"trainerDefeated","trainerId":"malva"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'thymeo', 'kalos', NULL, 37, 'Thyméo', 'Conseil 4', '/api/sprites/trainers/wikstrom.png', '[{"speciesId":707,"level":63,"iv":25,"nature":null},{"speciesId":476,"level":63,"iv":25,"nature":null},{"speciesId":212,"level":64,"iv":25,"nature":null},{"speciesId":227,"level":64,"iv":25,"nature":null},{"speciesId":681,"level":67,"iv":25,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 10500, NULL, 0, NULL, false, NULL, true, '{"type":"trainerDefeated","trainerId":"narcisse"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'dracena', 'kalos', NULL, 38, 'Dracéna', 'Conseil 4', '/api/sprites/trainers/drasna.png', '[{"speciesId":691,"level":64,"iv":25,"nature":null},{"speciesId":334,"level":64,"iv":25,"nature":null},{"speciesId":621,"level":66,"iv":25,"nature":null},{"speciesId":706,"level":67,"iv":25,"nature":null},{"speciesId":715,"level":69,"iv":25,"nature":null}]'::jsonb, 210, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 10500, NULL, 0, NULL, false, NULL, true, '{"type":"trainerDefeated","trainerId":"thymeo"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'maitre-dianthea', 'kalos', NULL, 39, 'Dianthéa', 'Maître de la Ligue', '/api/sprites/trainers/diantha.png', '[{"speciesId":701,"level":70,"iv":31,"nature":null},{"speciesId":697,"level":72,"iv":31,"nature":null},{"speciesId":699,"level":72,"iv":31,"nature":null},{"speciesId":711,"level":71,"iv":31,"nature":null},{"speciesId":706,"level":71,"iv":31,"nature":null},{"speciesId":282,"level":75,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 27000, NULL, 0, NULL, false, NULL, true, '{"type":"trainerDefeated","trainerId":"dracena"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'lysandre', 'kalos', 'repaire-team-flare', 40, 'Lysandre', 'Chef de la Team Flare', '/api/sprites/trainers/lysandre.png', '[{"speciesId":620,"level":85,"iv":31,"nature":null},{"speciesId":430,"level":85,"iv":31,"nature":null},{"speciesId":681,"level":87,"iv":31,"nature":null},{"speciesId":687,"level":87,"iv":31,"nature":null},{"speciesId":668,"level":87,"iv":31,"nature":null},{"speciesId":130,"level":91,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 45000, NULL, 0, NULL, false, NULL, true, '{"type":"trainerDefeated","trainerId":"maitre-dianthea"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-xerneas-brasenie', 'kalos', 'village-pokemon', 169, 'Brasénie', 'Scientifique de la Team Flare', '/api/sprites/trainers/bryony.png', '[{"speciesId":660,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":689,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":673,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":691,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":675,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":652,"formId":null,"level":78,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 15000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'xerneas'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-yveltal-myosotis', 'kalos', 'route-victoire-kalos', 170, 'Myosotis', 'Scientifique de la Team Flare', '/api/sprites/trainers/mable.png', '[{"speciesId":668,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":711,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":695,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":687,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":699,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":655,"formId":null,"level":78,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 15000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'yveltal'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-zygarde-xanthin', 'kalos', 'fond-grotte-coda', 171, 'Xanthin', 'Scientifique de la Team Flare', '/api/sprites/trainers/xerosic.png', '[{"speciesId":687,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":691,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":695,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":693,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":681,"formId":null,"level":78,"iv":31,"nature":null},{"speciesId":706,"formId":null,"level":79,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 20000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'zygarde'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-diancie-cassandre', 'kalos', 'royaume-des-diamants', 172, 'Cassandre', 'Voleuse de bijoux', '/api/sprites/trainers/beauty-gen6.png', '[{"speciesId":676,"formId":null,"level":74,"iv":31,"nature":null},{"speciesId":666,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":683,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":655,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":703,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":671,"formId":null,"level":77,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 15000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'diancie'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-hoopa-zahra', 'kalos', 'chambre-neant', 173, 'Zahra', 'Gardienne du vase', '/api/sprites/trainers/psychicf.png', '[{"speciesId":711,"formId":null,"level":74,"iv":31,"nature":null},{"speciesId":678,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":687,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":709,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":681,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":655,"formId":null,"level":77,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 15000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'hoopa'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-volcanion-theodule', 'kalos', 'vallee-des-geysers', 174, 'Théodule', 'Ingénieur', '/api/sprites/trainers/worker-gen6.png', '[{"speciesId":663,"formId":null,"level":75,"iv":31,"nature":null},{"speciesId":695,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":693,"formId":null,"level":76,"iv":31,"nature":null},{"speciesId":697,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":689,"formId":null,"level":77,"iv":31,"nature":null},{"speciesId":681,"formId":null,"level":79,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 20000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'volcanion'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-hoopa-dechaine-platane', 'kalos', 'chambre-neant', 175, 'Platane', 'Professeur Pokémon', '/api/sprites/trainers/sycamore.png', '[{"speciesId":652,"formId":null,"level":86,"iv":31,"nature":null},{"speciesId":655,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":658,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":671,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":700,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":697,"formId":null,"level":90,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 25000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'hoopa-dechaine'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-floette-eternelle-az', 'kalos', 'route-10-kalos', 176, 'A.Z.', 'Ancien roi de Kalos', '/api/sprites/trainers/az.png', '[{"speciesId":660,"formId":null,"level":86,"iv":31,"nature":null},{"speciesId":678,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":709,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":681,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":706,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":671,"formId":null,"level":90,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 25000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'floette-eternelle'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "trainers" ("content_version_id", "id", "region_id", "zone_id", "order", "name", "trainer_class", "sprite", "team", "time_limit_seconds", "rules", "money", "loot_table_id", "loot_rolls", "badge", "repeatable", "cooldown_minutes", "enabled", "unlock", "quest_id")
SELECT r."content_version_id", 'quete-zygarde-formes-serena', 'kalos', 'fond-grotte-coda', 177, 'Serena', 'Rivale', '/api/sprites/trainers/serena.png', '[{"speciesId":668,"formId":null,"level":86,"iv":31,"nature":null},{"speciesId":701,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":715,"formId":null,"level":87,"iv":31,"nature":null},{"speciesId":700,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":699,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":655,"formId":null,"level":90,"iv":31,"nature":null}]'::jsonb, 240, '{"teamSize":null,"maxLevel":null,"requiredTypes":[],"forbiddenTypes":[],"minPower":0}'::jsonb, 25000, NULL, 0, NULL, false, NULL, true, '{"type":"always"}'::jsonb, 'zygarde-formes'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-blindepique', 'kalos', 0, 'Méga-Blindépique', 'Affronte la lignée de Blindépique jusqu’à Méga-Blindépique.', 'veryHard', '{"speciesId":652,"formId":10292,"level":80,"iv":25,"nature":null}'::jsonb, 1.5, '[650,651,652]'::jsonb, '[{"speciesId":650,"formId":null,"level":65,"iv":25,"nature":null},{"speciesId":650,"formId":null,"level":68,"iv":25,"nature":null},{"speciesId":651,"formId":null,"level":71,"iv":25,"nature":null},{"speciesId":651,"formId":null,"level":74,"iv":25,"nature":null},{"speciesId":652,"formId":null,"level":77,"iv":25,"nature":null}]'::jsonb, 240, NULL, 8000, NULL, 0, 'chesnaughtite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-goupelin', 'kalos', 1, 'Méga-Goupelin', 'Affronte la lignée de Goupelin jusqu’à Méga-Goupelin.', 'veryHard', '{"speciesId":655,"formId":10293,"level":80,"iv":25,"nature":null}'::jsonb, 1.5, '[653,654,655]'::jsonb, '[{"speciesId":653,"formId":null,"level":65,"iv":25,"nature":null},{"speciesId":653,"formId":null,"level":68,"iv":25,"nature":null},{"speciesId":654,"formId":null,"level":71,"iv":25,"nature":null},{"speciesId":654,"formId":null,"level":74,"iv":25,"nature":null},{"speciesId":655,"formId":null,"level":77,"iv":25,"nature":null}]'::jsonb, 240, NULL, 8000, NULL, 0, 'delphoxite', 0.1, true, '{"type":"always"}'::jsonb, 'sun'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-amphinobi', 'kalos', 2, 'Méga-Amphinobi', 'Affronte la lignée de Amphinobi jusqu’à Méga-Amphinobi.', 'veryHard', '{"speciesId":658,"formId":10294,"level":80,"iv":25,"nature":null}'::jsonb, 1.5, '[656,657,658]'::jsonb, '[{"speciesId":656,"formId":null,"level":65,"iv":25,"nature":null},{"speciesId":656,"formId":null,"level":68,"iv":25,"nature":null},{"speciesId":657,"formId":null,"level":71,"iv":25,"nature":null},{"speciesId":657,"formId":null,"level":74,"iv":25,"nature":null},{"speciesId":658,"formId":null,"level":77,"iv":25,"nature":null}]'::jsonb, 240, NULL, 8000, NULL, 0, 'greninjite', 0.1, true, '{"type":"always"}'::jsonb, 'rain'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-nemelios', 'kalos', 3, 'Méga-Némélios', 'Affronte la lignée de Némélios jusqu’à Méga-Némélios.', 'hard', '{"speciesId":668,"formId":10295,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[667,668]'::jsonb, '[{"speciesId":667,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":667,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":667,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":668,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":668,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'pyroarite', 0.1, true, '{"type":"always"}'::jsonb, 'sun'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-floette', 'kalos', 4, 'Méga-Floette', 'Affronte la lignée de Floette jusqu’à Méga-Floette.', 'hard', '{"speciesId":670,"formId":10296,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[669,670]'::jsonb, '[{"speciesId":669,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":669,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":669,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":670,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":670,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'floettite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-mistigrix', 'kalos', 5, 'Méga-Mistigrix', 'Affronte la lignée de Mistigrix jusqu’à Méga-Mistigrix.', 'hard', '{"speciesId":678,"formId":10314,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[677,678]'::jsonb, '[{"speciesId":677,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":677,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":677,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":678,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":678,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'meowsticite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-sepiatroce', 'kalos', 6, 'Méga-Sepiatroce', 'Affronte la lignée de Sepiatroce jusqu’à Méga-Sepiatroce.', 'hard', '{"speciesId":687,"formId":10297,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[686,687]'::jsonb, '[{"speciesId":686,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":686,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":686,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":687,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":687,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'malamarite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-golgopathe', 'kalos', 7, 'Méga-Golgopathe', 'Affronte la lignée de Golgopathe jusqu’à Méga-Golgopathe.', 'hard', '{"speciesId":689,"formId":10298,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[688,689]'::jsonb, '[{"speciesId":688,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":688,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":688,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":689,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":689,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'barbaracite', 0.1, true, '{"type":"always"}'::jsonb, 'sand'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-kravarech', 'kalos', 8, 'Méga-Kravarech', 'Affronte la lignée de Kravarech jusqu’à Méga-Kravarech.', 'hard', '{"speciesId":691,"formId":10299,"level":65,"iv":18,"nature":null}'::jsonb, 1.5, '[690,691]'::jsonb, '[{"speciesId":690,"formId":null,"level":50,"iv":18,"nature":null},{"speciesId":690,"formId":null,"level":53,"iv":18,"nature":null},{"speciesId":690,"formId":null,"level":56,"iv":18,"nature":null},{"speciesId":691,"formId":null,"level":59,"iv":18,"nature":null},{"speciesId":691,"formId":null,"level":62,"iv":18,"nature":null}]'::jsonb, 180, NULL, 6500, NULL, 0, 'dragalgite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-brutalibre', 'kalos', 9, 'Méga-Brutalibré', 'Affronte la lignée de Brutalibré jusqu’à Méga-Brutalibré.', 'easy', '{"speciesId":701,"formId":10300,"level":50,"iv":10,"nature":null}'::jsonb, 1.5, '[701]'::jsonb, '[{"speciesId":701,"formId":null,"level":35,"iv":10,"nature":null},{"speciesId":701,"formId":null,"level":38,"iv":10,"nature":null},{"speciesId":701,"formId":null,"level":41,"iv":10,"nature":null},{"speciesId":701,"formId":null,"level":44,"iv":10,"nature":null},{"speciesId":701,"formId":null,"level":47,"iv":10,"nature":null}]'::jsonb, 180, NULL, 5000, NULL, 0, 'hawluchanite', 0.1, true, '{"type":"always"}'::jsonb, NULL
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-zygarde', 'kalos', 10, 'Méga-Zygarde', 'Affronte la lignée de Zygarde jusqu’à Méga-Zygarde.', 'extreme', '{"speciesId":718,"formId":10301,"level":95,"iv":31,"nature":null}'::jsonb, 1.25, '[718]'::jsonb, '[{"speciesId":718,"formId":null,"level":80,"iv":31,"nature":null},{"speciesId":718,"formId":null,"level":84,"iv":31,"nature":null},{"speciesId":718,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":718,"formId":null,"level":92,"iv":31,"nature":null}]'::jsonb, 300, NULL, 9500, NULL, 0, 'zygardite', 0.1, true, '{"type":"always"}'::jsonb, 'sand'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "dungeons" ("content_version_id", "id", "region_id", "order", "name", "description", "difficulty", "boss", "boss_hp_multiplier", "family_species_ids", "opponents", "time_limit_seconds", "cooldown_minutes", "money", "loot_table_id", "loot_rolls", "gem_item_id", "gem_chance", "enabled", "unlock", "weather")
SELECT r."content_version_id", 'mega-diancie', 'kalos', 11, 'Méga-Diancie', 'Affronte la lignée de Diancie jusqu’à Méga-Diancie.', 'extreme', '{"speciesId":719,"formId":10075,"level":95,"iv":31,"nature":null}'::jsonb, 1.25, '[719]'::jsonb, '[{"speciesId":719,"formId":null,"level":80,"iv":31,"nature":null},{"speciesId":719,"formId":null,"level":84,"iv":31,"nature":null},{"speciesId":719,"formId":null,"level":88,"iv":31,"nature":null},{"speciesId":719,"formId":null,"level":92,"iv":31,"nature":null}]'::jsonb, 300, NULL, 9500, NULL, 0, 'diancite', 0.1, true, '{"type":"always"}'::jsonb, 'sand'
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'xerneas', 'legendary', 0, 'L’arbre de vie', 'Au cœur du refuge des Pokémon, un arbre mort depuis huit cents ans se serait remis à bourgeonner. La Team Flare voudrait s’emparer de ce qui y dort.', NULL, 'kalos', true, '{"type":"trainerDefeated","trainerId":"maitre-dianthea"}'::jsonb, '[{"name":"Le souffle de vie","description":"Capture 10 Pokémon Fée à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"fairy","speciesId":null,"zoneId":null},"outcome":"Les Pokémon Fée que tu croises regardent tous vers l’est, vers un bois dont personne ne revient sans s’être perdu."},{"name":"L’éclat de ramure","description":"Trouve l’Éclat de ramure au Village Pokémon, lors d’une expédition lancée de jour.","condition":{"type":"questItem","itemId":"eclat-de-ramure","count":1,"zoneId":"village-pokemon","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":"day"},"outcome":"Des fleurs poussent dans la paume de ta main. L’éclat vient d’une ramure immense, bien plus grande que celle d’un Pokémon ordinaire."},{"name":"Les bourgeons du refuge","description":"Réussis une expédition au Village Pokémon avec 2 Pokémon Plante.","condition":{"type":"expedition","zoneId":"village-pokemon","count":1,"memberType":"grass","memberCount":2,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Tes Pokémon Plante s’arrêtent au pied d’un arbre gris. Une scientifique en rouge y branche déjà ses machines."},{"name":"La scientifique Brasénie","description":"Une scientifique de la Team Flare veut voler l’énergie de l’arbre : bats Brasénie (quête) au Village Pokémon.","condition":{"type":"trainerDefeated","trainerId":"quete-xerneas-brasenie"},"outcome":"« Toute cette vie, gâchée pour des bêtes… » Brasénie remballe ses câbles : « L’arbre ne craint ni le froid ni la nuit. L’acier, en revanche… »"},{"name":"L’arbre de vie","description":"Réussis une expédition au Village Pokémon avec 2 Pokémon Acier de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"village-pokemon","count":1,"memberType":"steel","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"L’écorce se fend dans une lumière aux sept couleurs. Xerneas se dresse à la place de l’arbre, et tout le bois refleurit d’un coup."}]'::jsonb, '{"currency":50000,"items":[{"itemId":"gold-bottle-cap","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":716,"level":70,"perfectIvs":3,"battle":{"level":70,"iv":31,"hpMultiplier":8,"statMultiplier":1.2,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":25},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'yveltal', 'legendary', 1, 'Le cocon de destruction', 'Xerneas éveillé, son contraire s’agite. Sous la Route Victoire, les mineurs parlent d’un cocon rouge et noir, froid comme la pierre, autour duquel plus rien ne pousse.', NULL, 'kalos', true, '{"type":"questCompleted","questId":"xerneas"}'::jsonb, '[{"name":"Les ailes de la nuit","description":"Capture 10 Pokémon Ténèbres à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"dark","speciesId":null,"zoneId":null},"outcome":"Les Pokémon Ténèbres que tu croises sont nerveux. Ils évitent tous la Route Victoire, même les plus féroces."},{"name":"La plume de destruction","description":"Trouve la Plume de destruction sur la Route Victoire de Kalos, lors d’une expédition lancée de nuit.","condition":{"type":"questItem","itemId":"plume-de-destruction","count":1,"zoneId":"route-victoire-kalos","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":"night"},"outcome":"La plume est glacée, et l’herbe fane là où tu la poses. Une piste de fleurs mortes s’enfonce sous la montagne."},{"name":"Au-dessus du gouffre","description":"Réussis une expédition sur la Route Victoire de Kalos avec 2 Pokémon Vol.","condition":{"type":"expedition","zoneId":"route-victoire-kalos","count":1,"memberType":"flying","memberCount":2,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Tes Pokémon Vol survolent le gouffre : tout en bas, un cocon bat comme un cœur, entouré de projecteurs."},{"name":"La scientifique Myosotis","description":"Une scientifique de la Team Flare étudie le cocon et compte bien le réveiller elle-même : bats Myosotis (quête) sur la Route Victoire.","condition":{"type":"trainerDefeated","trainerId":"quete-yveltal-myosotis"},"outcome":"« Tu ne sais pas ce que tu fais… » Myosotis coupe ses projecteurs : « Il prend la vie de tout ce qui l’approche. Seule la lumière des Pokémon Fée lui fait baisser les ailes. »"},{"name":"Le cocon de destruction","description":"Réussis une expédition sur la Route Victoire de Kalos avec 2 Pokémon Fée de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"route-victoire-kalos","count":1,"memberType":"fairy","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Le cocon s’ouvre en deux ailes immenses, et la montagne devient silencieuse. Yveltal pousse un cri qui éteint toutes les lampes."}]'::jsonb, '{"currency":50000,"items":[{"itemId":"gold-bottle-cap","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":717,"level":70,"perfectIvs":3,"battle":{"level":75,"iv":31,"hpMultiplier":8,"statMultiplier":1.2,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":25},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'zygarde', 'legendary', 2, 'Le gardien de l’équilibre', 'La vie et la destruction réveillées, l’équilibre de Kalos vacille. Au fond de la Grotte Coda, le fantôme vert que fuyaient les mineurs a rouvert les yeux.', NULL, 'kalos', true, '{"type":"allOf","conditions":[{"type":"questCompleted","questId":"xerneas"},{"type":"questCompleted","questId":"yveltal"}]}'::jsonb, '[{"name":"L’équilibre rompu","description":"Capture 10 Pokémon Dragon à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"dragon","speciesId":null,"zoneId":null},"outcome":"Un vieux mineur de Mozheim te raconte qu’un serpent vert surveille Kalos depuis les profondeurs, et qu’il ne sort que si tout menace de s’effondrer."},{"name":"La cellule égarée","description":"Trouve la Cellule égarée dans la Grotte Coda.","condition":{"type":"questItem","itemId":"cellule-egaree","count":1,"zoneId":"grotte-coda","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"La petite créature verte glisse de ta main et file dans une fissure. Derrière, un passage descend : le Fond de la Grotte Coda t’est ouvert."},{"name":"Les profondeurs","description":"Capture 6 Pokémon Dragon au Fond de la Grotte Coda.","condition":{"type":"catchPokemon","count":6,"pokemonType":"dragon","speciesId":null,"zoneId":"fond-grotte-coda"},"outcome":"Partout, des lueurs vertes se rassemblent et coulent vers la même salle. Un homme à lunettes rouges t’y attend."},{"name":"Le scientifique Xanthin","description":"Le dernier scientifique de la Team Flare veut enfermer le gardien pour ses expériences : bats Xanthin (quête) au Fond de la Grotte Coda.","condition":{"type":"trainerDefeated","trainerId":"quete-zygarde-xanthin"},"outcome":"« Quel dommage, un si beau sujet… » Xanthin s’efface en ricanant : « Le gardien est fait de terre et d’écailles. Le grand froid le ralentit. »"},{"name":"Le gardien de l’équilibre","description":"Réussis une expédition au Fond de la Grotte Coda avec 2 Pokémon Glace de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"fond-grotte-coda","count":1,"memberType":"ice","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les lueurs s’assemblent en un long corps noir et vert. Zygarde te fixe : il veut savoir si tu es une menace pour Kalos."}]'::jsonb, '{"currency":50000,"items":[{"itemId":"gold-bottle-cap","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":718,"level":70,"perfectIvs":3,"battle":{"level":75,"iv":31,"hpMultiplier":8,"statMultiplier":1.2,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":25},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'diancie', 'legendary', 3, 'La princesse des diamants', 'Dans un royaume caché sous la montagne, un grand diamant s’éteint. Sa princesse serait partie à la surface chercher de l’aide.', NULL, 'kalos', true, '{"type":"trainerDefeated","trainerId":"maitre-dianthea"}'::jsonb, '[{"name":"Les pierres qui chantent","description":"Capture 10 Pokémon Roche à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"rock","speciesId":null,"zoneId":null},"outcome":"Les parois de la Grotte Miroitante tintent sur ton passage. Dans un reflet, une petite silhouette rose te regarde, puis disparaît."},{"name":"L’éclat de diamant rose","description":"Trouve 2 Éclats de diamant rose dans la Grotte Miroitante.","condition":{"type":"questItem","itemId":"eclat-de-diamant-rose","count":2,"zoneId":"grotte-miroitante","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Rapprochés, les deux éclats se rallument et percent un passage dans la roche : le Royaume des Diamants t’est ouvert."},{"name":"Un royaume qui s’éteint","description":"Capture 5 Pokémon au Royaume des Diamants.","condition":{"type":"catchPokemon","count":5,"pokemonType":null,"speciesId":null,"zoneId":"royaume-des-diamants"},"outcome":"Des Strassie te guident jusqu’à une salle immense. Le grand diamant n’y luit presque plus, et quelqu’un est en train de le mesurer."},{"name":"La voleuse de bijoux","description":"Une voleuse de bijoux compte emporter le grand diamant, et la princesse avec : bats Cassandre (quête) au Royaume des Diamants.","condition":{"type":"trainerDefeated","trainerId":"quete-diancie-cassandre"},"outcome":"« Tant pis, je me contenterai des vitrines d’Illumis. » Cassandre s’éclipse : « Méfie-toi de la princesse, ses diamants coupent. Il n’y a que l’acier pour les parer. »"},{"name":"La princesse des diamants","description":"Réussis une expédition au Royaume des Diamants avec 2 Pokémon Acier de PE 900 ou plus.","condition":{"type":"expedition","zoneId":"royaume-des-diamants","count":1,"memberType":"steel","memberCount":2,"minMemberPower":900,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Diancie s’avance dans la lumière et serre ses mains : une pluie de diamants jaillit. Elle veut voir si tu sauras protéger son royaume."}]'::jsonb, '{"currency":75000,"items":[{"itemId":"ability-patch","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":719,"level":50,"perfectIvs":3,"battle":{"level":70,"iv":31,"hpMultiplier":4.5,"statMultiplier":1.15,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":30},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'hoopa', 'legendary', 4, 'Le farceur aux anneaux', 'Des objets disparaissent aux quatre coins de Kalos, et réapparaissent là où on ne les attend pas. Les victimes ont toutes entendu le même rire.', NULL, 'kalos', true, '{"type":"trainerDefeated","trainerId":"maitre-dianthea"}'::jsonb, '[{"name":"Un rire dans le vent","description":"Réussis une expédition sur les Routes 3 et 22 avec 2 Pokémon Psy.","condition":{"type":"expedition","zoneId":"route-3-kalos","count":1,"memberType":"psychic","memberCount":2,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Ton sac s’est retrouvé en haut d’un arbre. Tes Pokémon Psy fixent la cascade de la Route 22, où quelque chose vient de briller."},{"name":"Les anneaux dorés","description":"Trouve 2 Anneaux dorés à l’Hôtel Désolation, lors d’expéditions lancées de nuit.","condition":{"type":"questItem","itemId":"anneau-dore","count":2,"zoneId":"hotel-desolation","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":"night"},"outcome":"À travers l’anneau, on voit une grotte vide derrière une cascade. Tu y passes la main, puis le reste : la Chambre Néant t’est ouverte."},{"name":"Le vide habité","description":"Capture 5 Pokémon à la Chambre Néant.","condition":{"type":"catchPokemon","count":5,"pokemonType":null,"speciesId":null,"zoneId":"chambre-neant"},"outcome":"La grotte est vide, puis pleine de Poké Balls, puis vide à nouveau. Une femme soupire dans le noir : elle n’a pas l’air surprise."},{"name":"La gardienne du vase","description":"Une gardienne surveille le farceur depuis des générations et ne veut pas qu’on l’encourage : bats Zahra (quête) à la Chambre Néant.","condition":{"type":"trainerDefeated","trainerId":"quete-hoopa-zahra"},"outcome":"« Il t’aime bien, on dirait… » Zahra lève les yeux au ciel : « C’est un esprit farceur. Il ne prend au sérieux que les Pokémon Ténèbres. »"},{"name":"Le farceur aux anneaux","description":"Réussis une expédition à la Chambre Néant avec 2 Pokémon Ténèbres de PE 900 ou plus.","condition":{"type":"expedition","zoneId":"chambre-neant","count":1,"memberType":"dark","memberCount":2,"minMemberPower":900,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Un anneau s’ouvre sous tes pieds et te dépose au même endroit, à l’envers. Hoopa éclate de rire et lance ses anneaux : il a trouvé quelqu’un avec qui jouer."}]'::jsonb, '{"currency":75000,"items":[{"itemId":"ability-patch","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":720,"level":50,"perfectIvs":3,"battle":{"level":70,"iv":31,"hpMultiplier":4.5,"statMultiplier":1.15,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":30},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'volcanion', 'legendary', 5, 'Le maître de la vapeur', 'Des explosions secouent la Steppe d’Illumis, et la Centrale de Kalos n’y est pour rien. Quelqu’un ferait bouillir la terre depuis une vallée effacée des cartes.', NULL, 'kalos', true, '{"type":"trainerDefeated","trainerId":"maitre-dianthea"}'::jsonb, '[{"name":"Un Pokédex bien rempli","description":"Capture 80 % du Pokédex de Kalos.","condition":{"type":"regionDexPercent","regionId":"kalos","percent":80},"outcome":"Impressionné par ton Pokédex, le Prof. Platane te confie un vieux récit : celui d’un Pokémon de feu et d’eau qui aurait fait sauter une montagne."},{"name":"La soupape fumante","description":"Trouve la Soupape fumante sur la Route 13.","condition":{"type":"questItem","itemId":"soupape-fumante","count":1,"zoneId":"route-13-kalos","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"La soupape siffle et tire vers le nord. Derrière un rideau de vapeur, un chemin s’ouvre : la Vallée des Geysers t’est ouverte."},{"name":"La vallée brûlante","description":"Capture 6 Pokémon Feu dans la Vallée des Geysers.","condition":{"type":"catchPokemon","count":6,"pokemonType":"fire","speciesId":null,"zoneId":"vallee-des-geysers"},"outcome":"Les Pokémon de la vallée portent d’anciennes cicatrices : ils ont fui les hommes, et quelqu’un les protège. Un ingénieur y a pourtant planté ses tuyaux."},{"name":"L’ingénieur de la vallée","description":"Un ingénieur veut brancher la vallée sur ses machines, quitte à en chasser les Pokémon : bats Théodule (quête) dans la Vallée des Geysers.","condition":{"type":"trainerDefeated","trainerId":"quete-volcanion-theodule"},"outcome":"« Toute cette énergie, perdue… » Théodule replie ses plans : « La bête déteste les humains. Elle est pleine d’eau bouillante : le courant y passe très bien. »"},{"name":"Le maître de la vapeur","description":"Réussis une expédition dans la Vallée des Geysers avec 2 Pokémon Électrik de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"vallee-des-geysers","count":1,"memberType":"electric","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les deux bras de Volcanion crachent un nuage brûlant qui cache le ciel. Il ne fait confiance à aucun humain : à toi de lui montrer que tu es différent."}]'::jsonb, '{"currency":75000,"items":[{"itemId":"ability-patch","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[{"speciesId":721,"level":50,"perfectIvs":3,"battle":{"level":70,"iv":31,"hpMultiplier":4.5,"statMultiplier":1.15,"enrageHpFraction":0.5,"enragePercent":20,"timeLimitSeconds":300,"minPower":0,"requiredTypes":[],"captureChance":30},"roaming":null}]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'hoopa-dechaine', 'form', 6, 'Le Vase Scellé', 'Hoopa n’a pas toujours été si petit. Le Prof. Platane étudie un vase ancien où dormirait la part de sa puissance qu’on lui a retirée.', NULL, 'kalos', true, '{"type":"questCompleted","questId":"hoopa"}'::jsonb, '[{"name":"Le murmure du vase","description":"Réussis une expédition à la Chambre Néant avec Hoopa dans l’équipe.","condition":{"type":"expedition","zoneId":"chambre-neant","count":1,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[720],"weathers":[],"timeOfDay":null},"outcome":"Hoopa ne rit plus. Sur la paroi, son ombre a six bras et touche le plafond."},{"name":"Les fragments du sceau","description":"Trouve 3 Fragments du sceau à la Chambre Néant, lors d’expéditions lancées de nuit.","condition":{"type":"questItem","itemId":"fragment-du-sceau","count":3,"zoneId":"chambre-neant","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":"night"},"outcome":"Recollés, les fragments racontent l’histoire d’un géant qui voulait tous les trésors du monde, et d’un vase pour le contenir."},{"name":"Les esprits de Kalos","description":"Capture 10 Pokémon Spectre à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"ghost","speciesId":null,"zoneId":null},"outcome":"Les esprits se souviennent du géant. Selon eux, le bouchon du vase aurait été caché dans l’Hôtel Désolation."},{"name":"Les chambres vides","description":"Réussis 2 expéditions à l’Hôtel Désolation avec 2 Pokémon Ténèbres de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"hotel-desolation","count":2,"memberType":"dark","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Le bouchon servait de cale-porte dans la chambre 720. Le Prof. Platane t’attend à la Chambre Néant, le vase sous le bras."},{"name":"Le Prof. Platane","description":"Le Prof. Platane ne confiera pas une telle puissance à n’importe qui : bats-le à la Chambre Néant (quête).","condition":{"type":"trainerDefeated","trainerId":"quete-hoopa-dechaine-platane"},"outcome":"« Magnifique ! » Le Prof. Platane te tend le Vase Scellé avec précaution : « Fais-le tenir à Hoopa. Et si le ciel se couvre d’anneaux, reprends-le-lui vite. »"}]'::jsonb, '{"currency":50000,"items":[{"itemId":"vase-scelle","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'floette-eternelle', 'form', 7, 'La Fleur Éternelle', 'Un homme immense erre sur les routes de Kalos depuis trois mille ans. Il cherche une fleur, et le Pokémon qui la portait.', NULL, 'kalos', true, '{"type":"allOf","conditions":[{"type":"questCompleted","questId":"xerneas"},{"type":"questCompleted","questId":"yveltal"}]}'::jsonb, '[{"name":"Une silhouette sur la route","description":"Réussis une expédition sur la Route 4 avec Floette dans l’équipe.","condition":{"type":"expedition","zoneId":"route-4-kalos","count":1,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[670],"weathers":[],"timeOfDay":null},"outcome":"Un homme de trois mètres de haut s’arrête devant ton Floette. Il ouvre la bouche, la referme, et reprend sa route sans un mot."},{"name":"Les pétales éternels","description":"Trouve 3 Pétales éternels sur la Route 4, lors d’expéditions lancées de jour.","condition":{"type":"questItem","itemId":"petale-eternel","count":3,"zoneId":"route-4-kalos","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":"day"},"outcome":"Ces pétales rouges et noirs ne ressemblent à aucune fleur de Kalos. Ils auraient trois mille ans, et n’ont pas une ride."},{"name":"Les jardins de Kalos","description":"Capture 10 Pokémon Plante à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"grass","speciesId":null,"zoneId":null},"outcome":"Un jardinier reconnaît la fleur : elle est sculptée au pied des menhirs de Cromlac’h, à côté d’une couronne."},{"name":"La nuit des menhirs","description":"Réussis 2 expéditions sur la Route 10 avec 2 Pokémon Spectre de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"route-10-kalos","count":2,"memberType":"ghost","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les menhirs sont les tombes des Pokémon d’une guerre oubliée. Le roi qui l’a finie par une arme terrible est assis au milieu d’eux."},{"name":"Le roi errant","description":"A.Z. veut comprendre ce qui te lie à tes Pokémon : bats-le sur la Route 10 (quête).","condition":{"type":"trainerDefeated","trainerId":"quete-floette-eternelle-az"},"outcome":"« Merci… Je me sens libéré. » Une lumière descend du ciel jusque dans la main d’A.Z., qui te tend une fleur : « Fais-la tenir à ton Floette. Qu’elle ne serve plus jamais la guerre. »"}]'::jsonb, '{"currency":50000,"items":[{"itemId":"fleur-eternelle","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "quests" ("content_version_id", "id", "kind", "order", "name", "description", "image", "region_id", "enabled", "unlock", "steps", "rewards")
SELECT r."content_version_id", 'zygarde-formes', 'form', 8, 'Les Cellules de Zygarde', 'Zygarde n’est qu’à la moitié de sa puissance : le reste de son corps est éparpillé sous Kalos. Réunir ses Cellules donne sa Forme Parfaite, et ouvre le Nid des Cellules des souterrains, où dorment ses autres formes.', NULL, 'kalos', true, '{"type":"questCompleted","questId":"zygarde"}'::jsonb, '[{"name":"L’appel des Cellules","description":"Réussis une expédition au Fond de la Grotte Coda avec Zygarde dans l’équipe.","condition":{"type":"expedition","zoneId":"fond-grotte-coda","count":1,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[718],"weathers":[],"timeOfDay":null},"outcome":"Zygarde s’enroule sur lui-même et émet une lueur. Des centaines de petites lumières lui répondent, très loin sous la roche."},{"name":"Les Cellules éparpillées","description":"Trouve 5 Cellules de Zygarde au Fond de la Grotte Coda.","condition":{"type":"questItem","itemId":"cellule-de-zygarde","count":5,"zoneId":"fond-grotte-coda","chance":4,"memberType":null,"memberCount":0,"minMemberPower":0,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les Cellules se blottissent les unes contre les autres. Il en manque encore beaucoup : le sol de Kalos en est plein."},{"name":"Les creuseurs de Kalos","description":"Capture 10 Pokémon Sol à Kalos.","condition":{"type":"catchPokemon","count":10,"pokemonType":"ground","speciesId":null,"zoneId":null},"outcome":"Les Pokémon Sol que tu croises ont tous vu passer les petites lumières. Elles se dirigent vers les menhirs de la Route 10."},{"name":"L’énergie des menhirs","description":"Réussis 2 expéditions sur la Route 10 avec 2 Pokémon Fée de PE 1000 ou plus.","condition":{"type":"expedition","zoneId":"route-10-kalos","count":2,"memberType":"fairy","memberCount":2,"minMemberPower":1000,"speciesIds":[],"weathers":[],"timeOfDay":null},"outcome":"Les Cellules se détachent des menhirs et te suivent en file. Serena les a remarquées elle aussi : elle t’attend au Fond de la Grotte Coda."},{"name":"Serena","description":"Serena veut s’assurer que tu seras à la hauteur du gardien de Kalos : bats-la au Fond de la Grotte Coda (quête).","condition":{"type":"trainerDefeated","trainerId":"quete-zygarde-formes-serena"},"outcome":"« Je savais que ce serait toi. » Serena te tend le Cube de Zygarde : « Fais-le tenir à Zygarde, il prendra sa Forme Parfaite. Ses autres Cellules dorment encore plus bas : au départ d’une fouille dans les souterrains, choisis le Nid des Cellules à la place du Cœur de la Terre. »"}]'::jsonb, '{"currency":50000,"items":[{"itemId":"cube-zygarde","quantity":1}],"expeditionSlots":0,"daycareSlots":0,"incubators":0,"bonuses":[],"pokemon":[]}'::jsonb
FROM "regions" r
WHERE r."id" = 'kalos'
ON CONFLICT DO NOTHING;--> statement-breakpoint
-- Fossiles Mâchoire et Nageoire dans les souterrains (Profondeurs et Cavernes Oubliées), une fois
-- Kalos débloquée : ajoutés aux butins supplémentaires de ces zones, sans toucher aux autres.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{underground,tiers}',
  (
    SELECT jsonb_agg(
      CASE
        WHEN t->>'id' = 'profondeurs' AND NOT coalesce(t->'extraLoot', '[]'::jsonb) @> '[{"id":"profondeurs-kalos"}]'::jsonb
          THEN jsonb_set(t, '{extraLoot}', coalesce(t->'extraLoot', '[]'::jsonb) || '[{"id":"profondeurs-kalos","lootTableId":"butin-souterrains-profondeurs-kalos","unlock":{"type":"regionUnlocked","regionId":"kalos"}}]'::jsonb)
        WHEN t->>'id' = 'cavernes-oubliees' AND NOT coalesce(t->'extraLoot', '[]'::jsonb) @> '[{"id":"cavernes-oubliees-kalos"}]'::jsonb
          THEN jsonb_set(t, '{extraLoot}', coalesce(t->'extraLoot', '[]'::jsonb) || '[{"id":"cavernes-oubliees-kalos","lootTableId":"butin-souterrains-cavernes-kalos","unlock":{"type":"regionUnlocked","regionId":"kalos"}}]'::jsonb)
        ELSE t
      END
      ORDER BY i
    )
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS x(t, i)
  )
)
FROM "content_versions" v
WHERE v."id" = b."content_version_id"
  AND v."status" IN ('published', 'draft')
  AND EXISTS (SELECT 1 FROM "regions" r WHERE r."content_version_id" = b."content_version_id" AND r."id" = 'kalos')
  AND jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND jsonb_array_length(b."data"->'underground'->'tiers') > 0;--> statement-breakpoint
-- Nid des Cellules : zone du palier du Cœur de la Terre (même palier, même durée d'entrée), ouverte
-- par la quête « Les Cellules de Zygarde », rangée après les zones de ce palier.
UPDATE "balance_settings" b
SET "data" = jsonb_set(b."data", '{underground,tiers}', (
  WITH t AS (
    SELECT e.value AS v, e.ord::numeric AS ord
    FROM jsonb_array_elements(b."data"->'underground'->'tiers') WITH ORDINALITY AS e(value, ord)
  ),
  core AS (
    SELECT t.v FROM t WHERE t.v->>'id' = 'coeur' LIMIT 1
  ),
  added AS (
    SELECT
      jsonb_build_object(
        'id', 'nid-cellules',
        'name', 'Nid des Cellules',
        'level', core.v->'level',
        'minMinutes', core.v->'minMinutes',
        'lootTableId', 'butin-souterrains-nid-cellules',
        'unlock', '{"type":"questCompleted","questId":"zygarde-formes"}'::jsonb
      ) AS v,
      (SELECT max(t.ord) FROM t WHERE t.v->'level' = core.v->'level') + 0.5 AS ord
    FROM core
  )
  SELECT jsonb_agg(x.v ORDER BY x.ord)
  FROM (SELECT t.v, t.ord FROM t UNION ALL SELECT added.v, added.ord FROM added) x
))
FROM "content_versions" cv
WHERE cv."id" = b."content_version_id"
  AND cv."status" IN ('published', 'draft')
  AND jsonb_typeof(b."data"->'underground'->'tiers') = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'coeur' AND t.value ? 'level' AND t.value ? 'minMinutes'
  )
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(b."data"->'underground'->'tiers') t
    WHERE t.value->>'id' = 'nid-cellules'
  )
  AND EXISTS (SELECT 1 FROM "quests" q WHERE q."content_version_id" = b."content_version_id" AND q."id" = 'zygarde-formes')
  AND EXISTS (SELECT 1 FROM "loot_tables" l WHERE l."content_version_id" = b."content_version_id" AND l."id" = 'butin-souterrains-nid-cellules');--> statement-breakpoint
-- Lot Trousselin, au prix actuel de Porygon (1 000 jetons à défaut), juste après Zorua (à la fin
-- sinon), s'il n'existe pas encore.
UPDATE "balance_settings" AS b
SET "data" = jsonb_set(
  b."data",
  '{casino,prizes}',
  (
    WITH old AS (
      SELECT p, i::numeric AS pos
      FROM jsonb_array_elements(b."data"->'casino'->'prizes') WITH ORDINALITY AS t(p, i)
    ),
    anchor AS (
      SELECT coalesce((SELECT pos FROM old WHERE p->>'id' = 'zorua'), (SELECT max(pos) FROM old), 0) AS pos
    ),
    klefki AS (
      SELECT jsonb_build_object(
        'id', 'klefki',
        'reward', jsonb_build_object('type', 'pokemon', 'speciesId', 707, 'level', 5),
        'coins', coalesce((SELECT (p->>'coins')::int FROM old WHERE p->>'id' = 'porygon'), 1000),
        'unlock', jsonb_build_object('type', 'regionUnlocked', 'regionId', 'kalos')
      ) AS p, anchor.pos + 0.5 AS pos
      FROM anchor
    )
    SELECT jsonb_agg(all_prizes.p ORDER BY all_prizes.pos)
    FROM (SELECT p, pos FROM old UNION ALL SELECT p, pos FROM klefki) AS all_prizes
  )
)
FROM "content_versions" v
WHERE v."id" = b."content_version_id"
  AND v."status" IN ('published', 'draft')
  AND EXISTS (SELECT 1 FROM "regions" r WHERE r."content_version_id" = b."content_version_id" AND r."id" = 'kalos')
  AND jsonb_typeof(b."data"->'casino'->'prizes') = 'array'
  AND NOT b."data"->'casino'->'prizes' @> '[{"id": "klefki"}]'::jsonb;--> statement-breakpoint
-- Pikachu Casquette de Kalos (Route 2, avec Grenousse dans l'équipe), à la suite des rencontres
-- spéciales déjà réglées. Même liste que seed/special-encounters.ts.
UPDATE "zones" z
SET "special_encounters" = z."special_encounters" || '[{"speciesId":25,"formId":10098,"minLevel":3,"maxLevel":5,"requiredSpeciesId":656,"requiredFormId":null,"chance":2,"hint":"Une casquette rouge et noire flotte sur une flaque, là où un dresseur rattrapa une petite grenouille tombée d’une tour."}]'::jsonb
FROM "content_versions" cv
WHERE cv."id" = z."content_version_id" AND cv."status" IN ('published', 'draft')
  AND z."id" = 'route-2-kalos'
  AND NOT z."special_encounters" @> '[{"formId":10098}]'::jsonb;
