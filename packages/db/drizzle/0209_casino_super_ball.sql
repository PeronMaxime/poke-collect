-- Casino : le symbole « poke-ball » de la machine à sous devient « great-ball » (Super Ball). Seule
-- la clé est renommée : poids et gain réglés dans l'admin sont gardés (versions publiées et
-- brouillons). Le symbole « berry » garde son identifiant (seule son image change, Baie Nanana).
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{casino,symbols}',
  ("data"->'casino'->'symbols') - 'poke-ball'
    || jsonb_build_object('great-ball', "data"->'casino'->'symbols'->'poke-ball')
)
WHERE "data"->'casino'->'symbols' ? 'poke-ball';
