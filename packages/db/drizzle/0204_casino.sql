ALTER TYPE "public"."pokemon_origin" ADD VALUE 'casino';--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "casino_coins" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "casino_opened_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_casino_coins_nonnegative" CHECK ("player_profiles"."casino_coins" >= 0);