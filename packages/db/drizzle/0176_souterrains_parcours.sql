-- Parcours d'une fouille : une zone par palier, choisi au départ. Une fouille vers une destination
-- alternative (0173) garde son choix : les Strates Originelles au palier 3, les autres paliers à
-- leur zone par défaut. La colonne destination_id est retirée ensuite (0177).
ALTER TABLE "underground_digs" ADD COLUMN "route" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
UPDATE "underground_digs" SET "route" = jsonb_build_array("destination_id") WHERE "destination_id" IS NOT NULL;
