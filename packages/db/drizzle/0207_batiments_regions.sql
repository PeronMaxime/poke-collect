-- Bâtiments de Sinnoh à Paldea, sur le modèle de Johto et Hoenn : un emplacement d'expédition et
-- un Centre Pokémon par région débloquée, une pension à 2 badges de la région (Hisui, sans arène :
-- à son ouverture), 2 places de restauration au Laboratoire à 4 badges dans les régions à fossiles
-- (Sinnoh, Unys, Kalos, Galar). Un palier n'est ajouté que si le bâtiment n'en a pas déjà un de même
-- condition : les quantités réglées dans l'admin sont gardées (versions publiées et brouillons).
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{facilityUnlocks,expedition}',
  coalesce("data"->'facilityUnlocks'->'expedition', '[]'::jsonb) || coalesce((
    SELECT jsonb_agg(s.step ORDER BY s.ord)
    FROM (VALUES
      (0, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"sinnoh"}}'::jsonb),
      (1, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"unys"}}'::jsonb),
      (2, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"kalos"}}'::jsonb),
      (3, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"alola"}}'::jsonb),
      (4, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"galar"}}'::jsonb),
      (5, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"hisui"}}'::jsonb),
      (6, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"paldea"}}'::jsonb)
    ) AS s(ord, step)
    WHERE NOT coalesce("data"->'facilityUnlocks'->'expedition', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('unlock', s.step->'unlock'))
  ), '[]'::jsonb)
)
WHERE jsonb_typeof("data"->'facilityUnlocks') = 'object';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{facilityUnlocks,daycare}',
  coalesce("data"->'facilityUnlocks'->'daycare', '[]'::jsonb) || coalesce((
    SELECT jsonb_agg(s.step ORDER BY s.ord)
    FROM (VALUES
      (0, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"sinnoh"}}'::jsonb),
      (1, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"unys"}}'::jsonb),
      (2, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"kalos"}}'::jsonb),
      (3, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"alola"}}'::jsonb),
      (4, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"galar"}}'::jsonb),
      (5, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"hisui"}}'::jsonb),
      (6, '{"amount":1,"unlock":{"type":"badgeCount","count":2,"regionId":"paldea"}}'::jsonb)
    ) AS s(ord, step)
    WHERE NOT coalesce("data"->'facilityUnlocks'->'daycare', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('unlock', s.step->'unlock'))
  ), '[]'::jsonb)
)
WHERE jsonb_typeof("data"->'facilityUnlocks') = 'object';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{facilityUnlocks,laboratory}',
  coalesce("data"->'facilityUnlocks'->'laboratory', '[]'::jsonb) || coalesce((
    SELECT jsonb_agg(s.step ORDER BY s.ord)
    FROM (VALUES
      (0, '{"amount":2,"unlock":{"type":"badgeCount","count":4,"regionId":"sinnoh"}}'::jsonb),
      (1, '{"amount":2,"unlock":{"type":"badgeCount","count":4,"regionId":"unys"}}'::jsonb),
      (2, '{"amount":2,"unlock":{"type":"badgeCount","count":4,"regionId":"kalos"}}'::jsonb),
      (3, '{"amount":2,"unlock":{"type":"badgeCount","count":4,"regionId":"galar"}}'::jsonb)
    ) AS s(ord, step)
    WHERE NOT coalesce("data"->'facilityUnlocks'->'laboratory', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('unlock', s.step->'unlock'))
  ), '[]'::jsonb)
)
WHERE jsonb_typeof("data"->'facilityUnlocks') = 'object';--> statement-breakpoint
UPDATE "balance_settings"
SET "data" = jsonb_set(
  "data",
  '{facilityUnlocks,center}',
  coalesce("data"->'facilityUnlocks'->'center', '[]'::jsonb) || coalesce((
    SELECT jsonb_agg(s.step ORDER BY s.ord)
    FROM (VALUES
      (0, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"sinnoh"}}'::jsonb),
      (1, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"unys"}}'::jsonb),
      (2, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"kalos"}}'::jsonb),
      (3, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"alola"}}'::jsonb),
      (4, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"galar"}}'::jsonb),
      (5, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"hisui"}}'::jsonb),
      (6, '{"amount":1,"unlock":{"type":"regionUnlocked","regionId":"paldea"}}'::jsonb)
    ) AS s(ord, step)
    WHERE NOT coalesce("data"->'facilityUnlocks'->'center', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('unlock', s.step->'unlock'))
  ), '[]'::jsonb)
)
WHERE jsonb_typeof("data"->'facilityUnlocks') = 'object';
--> statement-breakpoint
-- Page « À faire » : la suite de cette mise à jour.
INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES
('todo', 'Bâtiments des régions à venir : badges et maximum d’expéditions', 'Les paliers de Sinnoh à Paldea ont été ajoutés dans Progression → Bâtiments (0207). Les pensions (2 badges) et places du Laboratoire (4 badges) d’Unys, Kalos, Alola, Galar et Paldea demandent plus de badges que la région n’en a pour l’instant : alerte de cohérence attendue jusqu’à l’ajout de leurs arènes. Hisui, sans arène, ouvre sa pension à son déblocage. Le maximum d’emplacements d’expédition (9) ne laisse pas profiter des derniers paliers (2 au départ + 9 promis) : le relever dans Équilibrage si voulu.', NULL);
