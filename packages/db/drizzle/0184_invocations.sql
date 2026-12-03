ALTER TYPE "public"."pokemon_origin" ADD VALUE 'summon' BEFORE 'admin';--> statement-breakpoint
ALTER TABLE "legendary_battles" ALTER COLUMN "quest_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "legendary_battles" ADD COLUMN "summon_item_id" text;--> statement-breakpoint
ALTER TABLE "legendary_battles" ADD CONSTRAINT "legendary_battles_quest_or_summon" CHECK (("legendary_battles"."quest_id" is null) <> ("legendary_battles"."summon_item_id" is null));