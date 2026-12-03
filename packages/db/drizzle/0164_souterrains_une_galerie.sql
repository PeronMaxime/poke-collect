-- Souterrains : une seule galerie. Plus de numéro de galerie ; une fouille en cours au plus par joueur.
DROP INDEX "underground_digs_gallery_active";--> statement-breakpoint
DROP INDEX "underground_digs_owner_active";--> statement-breakpoint
CREATE UNIQUE INDEX "underground_digs_owner_active" ON "underground_digs" USING btree ("owner_id") WHERE "underground_digs"."claimed_at" is null;--> statement-breakpoint
ALTER TABLE "underground_digs" DROP COLUMN "gallery_index";