-- Casino : deux symboles de la machine à sous changent d'image et d'identifiant. « porygon »
-- devient « big-nugget » (Maxi Pépite), « pikachu » devient « big-mushroom » (Gros Champi). Seules
-- les clés sont renommées : poids et gains réglés dans l'admin sont gardés (versions publiées et
-- brouillons).
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{casino,symbols}',
  ("data"->'casino'->'symbols') - 'porygon' - 'pikachu' || jsonb_build_object(
    'big-nugget', "data"->'casino'->'symbols'->'porygon',
    'big-mushroom', "data"->'casino'->'symbols'->'pikachu'
  )
)
WHERE "data"->'casino'->'symbols' ? 'porygon' AND "data"->'casino'->'symbols' ? 'pikachu';
