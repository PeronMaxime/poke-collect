-- Boutique de combat, prix revus : les objets tenus de combat qui ne boostent pas un type (Restes,
-- Bandeau Muscle, Lunettes Sages, Vive Griffe, Lentilscope, Ceinture Pro) passent épiques et à
-- 120 PC ; les objets de type restent rares et passent à 60 PC, comme la Peau Métal (épique, comme
-- les objets d'évolution). Changements ciblés, dans toutes les versions de contenu : une rareté ou
-- un prix déjà changé dans l'admin (autre que celui d'origine, 0223) est gardé. Les prix de revente
-- ne bougent pas. Même contenu que le seed.
UPDATE "items" SET "rarity" = 'epic'
WHERE "id" IN ('leftovers', 'muscle-band', 'wise-glasses', 'quick-claw', 'scope-lens', 'expert-belt')
  AND "rarity" = 'rare';--> statement-breakpoint
UPDATE "shop_entries" SET "price" = 120
WHERE "id" IN ('combat-leftovers', 'combat-muscle-band', 'combat-wise-glasses', 'combat-quick-claw', 'combat-scope-lens', 'combat-expert-belt')
  AND "currency" = 'battlePoints' AND "price" = 40;--> statement-breakpoint
UPDATE "shop_entries" SET "price" = 60
WHERE "id" = 'combat-metal-coat' AND "currency" = 'battlePoints' AND "price" = 120;--> statement-breakpoint
UPDATE "shop_entries" SET "price" = 60
WHERE "id" IN ('combat-black-belt', 'combat-black-glasses', 'combat-charcoal', 'combat-dragon-fang', 'combat-fairy-feather', 'combat-hard-stone', 'combat-magnet', 'combat-miracle-seed', 'combat-mystic-water', 'combat-never-melt-ice', 'combat-poison-barb', 'combat-sharp-beak', 'combat-silk-scarf', 'combat-silver-powder', 'combat-soft-sand', 'combat-spell-tag', 'combat-twisted-spoon')
  AND "currency" = 'battlePoints' AND "price" = 40;--> statement-breakpoint
-- Page « À faire » : la tâche de suivi des prix cite les nouveaux.
UPDATE "admin_tasks"
SET "details" = replace("details", 'objets tenus 40 PC (épiques 120)', 'objets de type et Peau Métal 60 PC, autres objets tenus 120'), "updated_at" = now()
WHERE "title" = 'Arènes : prix de la boutique de combat';
