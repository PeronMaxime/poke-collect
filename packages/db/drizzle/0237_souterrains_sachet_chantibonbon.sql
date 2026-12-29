-- Souterrains, palier 1 : le Sachet Senteur (Fluvetin → Cocotine) dans les Galeries et le Chantibonbon
-- (Sucroquin → Cupcanaille) dans la Grotte Cristalline, à la chance de la Pierre Soleil (1,5 % par
-- coup de pioche) : ils ne s'obtenaient nulle part. Même contenu que seed/underground.ts. Ajouts en
-- fin de table, le reste ne bouge pas ; rien si l'objet y est déjà ou n'existe pas. Idempotente.
UPDATE "loot_tables" t SET "entries" = t."entries" || jsonb_build_array(jsonb_build_object('itemId', v."item_id", 'chance', 0.015, 'min', 1, 'max', 1))
FROM (VALUES
  ('butin-souterrains-galeries', 'sachet'),
  ('butin-souterrains-grotte-cristalline', 'whipped-dream')
) AS v("table_id", "item_id")
WHERE t."id" = v."table_id"
  AND EXISTS (SELECT 1 FROM "items" i WHERE i."content_version_id" = t."content_version_id" AND i."id" = v."item_id")
  AND NOT t."entries" @> jsonb_build_array(jsonb_build_object('itemId', v."item_id"));
