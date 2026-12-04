-- Prix des reliques baissés : Vieux Bijou 100 000 → 75 000, Vieux Santon 200 000 → 100 000,
-- Vieux Tortil 300 000 → 150 000 (le Vieux Vase reste à 50 000). Au palier 3 des souterrains, ces
-- quatre reliques faisaient les deux tiers du gain moyen en argent et un seul tirage valait une
-- dizaine de jours de fouille. Même contenu que le seed (packages/content/src/seed/artifacts.ts).
-- Sans écraser l'admin : un prix ne change que s'il est encore celui d'origine. Le suivi
-- « Zones des souterrains » de « À faire » (0189) prend le nouveau gain attendu.
UPDATE "items" i SET "sell_price" = p."new_price"
FROM (VALUES
  ('relic-band', 100000, 75000),
  ('relic-statue', 200000, 100000),
  ('relic-crown', 300000, 150000)
) AS p("id", "old_price", "new_price")
WHERE i."id" = p."id" AND i."sell_price" = p."old_price";
--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = replace(
  "details",
  'Surveiller les gains des artefacts du palier 3 (environ 30 000 par fouille de 24 h en moyenne dans chaque zone)',
  'Surveiller les gains des artefacts du palier 3 (environ 22 000 par fouille de 24 h en moyenne dans chaque zone, depuis la baisse des reliques de la migration 0190 : Vieux Bijou 75 000, Vieux Santon 100 000, Vieux Tortil 150 000)'
), "updated_at" = now()
WHERE "done_at" IS NULL AND "title" = 'Zones des souterrains : artefacts et fossiles mêlés';
