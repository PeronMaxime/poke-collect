-- Décompte des expéditions déjà réclamées (colonnes de 0199) : rencontres, captures (transférées
-- comprises) et chromatiques croisés mais pas capturés, comptés comme le faisait la Fiche Dresseur
-- en relisant chaque résultat. Les nouvelles réclamations les écrivent elles-mêmes.
UPDATE "expeditions" SET
  "encounter_count" = coalesce(jsonb_array_length("result" -> 'encounters'), 0),
  "captured_count" = (
    SELECT count(*) FROM jsonb_array_elements("result" -> 'encounters') AS e
    WHERE e ->> 'outcome' = 'captured'
  ),
  "missed_shiny_count" = (
    SELECT count(*) FROM jsonb_array_elements("result" -> 'encounters') AS e
    WHERE (e ->> 'isShiny')::boolean AND e ->> 'outcome' <> 'captured'
  )
WHERE "result" IS NOT NULL AND jsonb_typeof("result" -> 'encounters') = 'array';
