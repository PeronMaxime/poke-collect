-- Boutique de combat triée par prix croissant (demande de l'utilisateur) : l'ordre d'affichage de
-- ses articles suit leur prix en Points Combat ; à prix égal, leur ordre d'avant (0223), qui garde
-- groupés les objets de type, les Aromates… Seuls les articles en Points Combat de la catégorie
-- « Combat » sont renumérotés, dans chaque version de contenu (publiées et brouillons).
UPDATE "shop_entries" e
SET "order" = r."rank"
FROM (
  SELECT "content_version_id", "id",
    row_number() OVER (PARTITION BY "content_version_id" ORDER BY "price", "order", "id") - 1 AS "rank"
  FROM "shop_entries"
  WHERE "category_id" = 'combat' AND "currency" = 'battlePoints'
) r
WHERE e."content_version_id" = r."content_version_id" AND e."id" = r."id" AND e."order" <> r."rank";
