ALTER TABLE "expeditions" ADD COLUMN "encounter_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "expeditions" ADD COLUMN "captured_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "expeditions" ADD COLUMN "missed_shiny_count" integer DEFAULT 0 NOT NULL;