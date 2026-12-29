-- Fossiles de Kalos (Mâchoire, Nageoire) : un seul site de fouilles en expédition, la Grotte
-- Étincelante, comme pour les autres régions. 0233 en mettait aussi (1 %) dans douze zones rocheuses.
-- Seules ces deux entrées sortent des tables des zones, le reste du butin ne bouge pas (réglages de
-- l'admin compris). Les souterrains gardent les leurs. Idempotente.
UPDATE "loot_tables" SET "entries" = (
  SELECT coalesce(jsonb_agg(e ORDER BY n), '[]'::jsonb)
  FROM jsonb_array_elements("entries") WITH ORDINALITY AS x(e, n)
  WHERE e->>'itemId' NOT IN ('jaw-fossil', 'sail-fossil')
)
WHERE "id" LIKE 'butin-zone-%' AND "id" <> 'butin-zone-grotte-etincelante'
  AND ("entries" @> '[{"itemId":"jaw-fossil"}]'::jsonb OR "entries" @> '[{"itemId":"sail-fossil"}]'::jsonb);
