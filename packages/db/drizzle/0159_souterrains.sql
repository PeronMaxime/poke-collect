CREATE TABLE "underground_digs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"gallery_index" smallint NOT NULL,
	"team" jsonb NOT NULL,
	"minutes" integer NOT NULL,
	"tier_ids" jsonb NOT NULL,
	"content_version_id" integer NOT NULL,
	"seed" bigint NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"claimed_at" timestamp with time zone,
	"loot" jsonb,
	CONSTRAINT "underground_digs_minutes_positive" CHECK ("underground_digs"."minutes" > 0)
);
--> statement-breakpoint
ALTER TABLE "underground_digs" ADD CONSTRAINT "underground_digs_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "underground_digs" ADD CONSTRAINT "underground_digs_content_version_id_content_versions_id_fk" FOREIGN KEY ("content_version_id") REFERENCES "public"."content_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "underground_digs_owner_active" ON "underground_digs" USING btree ("owner_id") WHERE "underground_digs"."claimed_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "underground_digs_gallery_active" ON "underground_digs" USING btree ("owner_id","gallery_index") WHERE "underground_digs"."claimed_at" is null;