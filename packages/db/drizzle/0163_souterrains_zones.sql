-- Souterrains : les Pokémon traversent les zones au fil de la fouille, et chaque coup de pioche ne
-- tire que dans la zone où ils se trouvent. Galeries dès le début (0), Profondeurs de 2 h à 10 h,
-- Cœur de la Terre au-delà. Une seule galerie, pour toujours : le réglage du nombre de galeries et
-- ses paliers de déblocage (Progression → Bâtiments) disparaissent. Dans chaque version de
-- contenu ; seuls ces champs changent. Les tâches « À faire » des souterrains suivent.
UPDATE "balance_settings"
SET "data" = jsonb_set("data", '{underground,tiers}', (
  SELECT coalesce(jsonb_agg(
    CASE t.value->>'id'
      WHEN 'galeries' THEN jsonb_set(t.value, '{minMinutes}', '0'::jsonb)
      WHEN 'profondeurs' THEN jsonb_set(t.value, '{minMinutes}', '120'::jsonb)
      WHEN 'coeur' THEN jsonb_set(t.value, '{minMinutes}', '600'::jsonb)
      ELSE t.value
    END ORDER BY t.ordinality), '[]'::jsonb)
  FROM jsonb_array_elements("data"->'underground'->'tiers') WITH ORDINALITY AS t
))
WHERE jsonb_typeof("data"->'underground'->'tiers') = 'array';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = "data" #- '{underground,galleries}'
WHERE "data"->'underground' ? 'galleries';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = "data" #- '{facilityUnlocks,underground}'
WHERE jsonb_typeof("data"->'facilityUnlocks') = 'object' AND "data"->'facilityUnlocks' ? 'underground';--> statement-breakpoint
UPDATE "admin_tasks" SET "done_at" = now()
WHERE "title" = 'Souterrains : paliers de galeries à régler' AND "done_at" IS NULL;--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = 'Réglages de départ : une galerie, 3 Pokémon Sol, 1 à 24 h, 1 coup de pioche par Pokémon et par heure, tiré dans la zone où ils sont à ce moment. Galeries (2 premières heures) : pierres courantes 2 %, pierres rares 1,5 % par coup, soit 6 coups au plus par fouille. Profondeurs (2 h à 10 h) : vide, en attente de nouveaux objets. Cœur de la Terre (après 10 h) : objets tenus 0,6 %. Surveiller si les pierres deviennent trop rares (seulement 6 coups) et les objets tenus trop rares ou trop faciles (Admin → Souterrains et tables de butin « Souterrains — … »).'
WHERE "title" = 'Équilibrage des souterrains'
  AND "details" = 'Réglages de départ : 1 coup de pioche par Pokémon Sol et par heure, 1 à 24 h, 3 Pokémon par galerie. Chances par coup : pierres courantes 2 % et pierres rares 1,5 % (toutes dès 1 h, palier « Galeries »), objets tenus 0,6 % (dès 8 h). Le palier « Profondeurs » (dès 4 h) est vide, en attente de nouveaux objets. Surveiller si les objets tenus sont trop rares ou les pierres trop faciles (Admin → Souterrains et tables de butin « Souterrains — … »).';--> statement-breakpoint
UPDATE "admin_tasks"
SET "details" = 'Les pierres rares sont passées dans les Galeries (0162) : la zone « Profondeurs » (de 2 h à 10 h de fouille) ne donne plus rien. Y ajouter les nouveaux objets prévus (table de butin « Souterrains — Profondeurs »).'
WHERE "title" = 'Souterrains : objets du palier « Profondeurs »'
  AND "details" = 'Les pierres rares sont passées dans les Galeries (0162) : le palier « Profondeurs » (dès 4 h de fouille) ne donne plus rien. Y ajouter les nouveaux objets prévus (table de butin « Souterrains — Profondeurs »).';
