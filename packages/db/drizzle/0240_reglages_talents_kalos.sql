-- Réglages des talents de Kalos faits dans l'admin en local le 28 décembre, reportés pour la
-- production. Chaque talent n'est remplacé que s'il a encore la valeur de 0233 : un réglage fait
-- depuis dans l'admin est gardé. Déclic Tactique a sa propre migration (0239). Idempotente.
UPDATE "abilities" SET "effects" = '[{"type":"statusImmunity","statuses":["paralysis"],"scope":"team","conditions":[]}]'::jsonb
WHERE "id" = 'aroma-veil'
  AND "effects" = '[{"type":"modifier","param":"happiness","value":15,"scope":"team","conditions":[]},{"type":"statusImmunity","statuses":["paralysis","sleep"],"scope":"team","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"damageTaken","value":-15,"scope":"team","conditions":[{"type":"attackType","types":["fairy","dark"]}]}]'::jsonb
WHERE "id" = 'aura-break'
  AND "effects" = '[{"type":"modifier","param":"damageTaken","value":-20,"scope":"self","conditions":[{"type":"attackType","types":["fairy","dark"]}]},{"type":"modifier","param":"damageDealt","value":10,"scope":"self","conditions":[]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"modifier","param":"damageTaken","value":-20,"scope":"self","conditions":[{"type":"attackCategory","category":"physical"}]}]'::jsonb
WHERE "id" = 'gooey'
  AND "effects" = '[{"type":"modifier","param":"damageTaken","value":-10,"scope":"self","conditions":[{"type":"attackCategory","category":"physical"}]}]'::jsonb;--> statement-breakpoint
UPDATE "abilities" SET "effects" = '[{"type":"statusImmunity","statuses":["sleep"],"scope":"team","conditions":[]}]'::jsonb
WHERE "id" = 'sweet-veil'
  AND "effects" = '[{"type":"statusImmunity","statuses":["sleep"],"scope":"team","conditions":[]},{"type":"modifier","param":"happiness","value":10,"scope":"team","conditions":[]}]'::jsonb;
