-- Texte de fin de la quête « Les Plaques d'Arceus » : Basile ne donne plus de Plaque Terre (la
-- récompense a été retirée en 0175), la quête ouvre seulement les Strates Originelles. Seule la
-- dernière étape est réécrite, et seulement si son texte est encore celui d'origine (un texte
-- retouché dans l'admin est gardé).
UPDATE "quests" q
SET "steps" = (
  SELECT jsonb_agg(
    CASE
      WHEN s.value->>'outcome' = '« Tu as la force qu’il faut. » Basile te tend sa propre trouvaille, une Plaque Terre : « Les autres dorment dans les Strates Originelles. Au départ d’une fouille, choisis-les à la place du Cœur de la Terre. »'
      THEN jsonb_set(s.value, '{outcome}', to_jsonb('« Tu as la force qu’il faut. » Basile s’écarte et te montre l’escalier qui s’enfonce sous les ruines : « Les plaques d’Arceus dorment là-dessous, dans les Strates Originelles. Au départ d’une fouille dans les souterrains, choisis-les à la place du Cœur de la Terre. »'::text))
      ELSE s.value
    END
    ORDER BY s.ordinality
  )
  FROM jsonb_array_elements(q."steps") WITH ORDINALITY s
)
WHERE q."id" = 'plaques-arceus'
  AND jsonb_typeof(q."steps") = 'array'
  AND jsonb_array_length(q."steps") > 0;
