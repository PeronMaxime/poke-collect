CREATE TABLE "arena_battles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"arena_id" uuid NOT NULL,
	"team" jsonb NOT NULL,
	"setup" jsonb NOT NULL,
	"commands" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"content_version_id" integer NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"fled_at_ms" integer,
	"claimed_at" timestamp with time zone,
	"result_seen_at" timestamp with time zone,
	"outcome" text,
	"result" jsonb,
	"champion_notified_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "arenas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"team" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"open" boolean DEFAULT false NOT NULL,
	"wins" integer DEFAULT 0 NOT NULL,
	"losses" integer DEFAULT 0 NOT NULL,
	"journal_seen_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "shop_entries" ADD COLUMN "currency" text DEFAULT 'money' NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "battle_points" bigint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "trainer_renown" integer;--> statement-breakpoint
ALTER TABLE "player_profiles" ADD COLUMN "champion_renown" integer;--> statement-breakpoint
ALTER TABLE "arena_battles" ADD CONSTRAINT "arena_battles_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_battles" ADD CONSTRAINT "arena_battles_arena_id_arenas_id_fk" FOREIGN KEY ("arena_id") REFERENCES "public"."arenas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arena_battles" ADD CONSTRAINT "arena_battles_content_version_id_content_versions_id_fk" FOREIGN KEY ("content_version_id") REFERENCES "public"."content_versions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "arenas" ADD CONSTRAINT "arenas_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "arena_battles_owner_arena" ON "arena_battles" USING btree ("owner_id","arena_id","started_at");--> statement-breakpoint
CREATE INDEX "arena_battles_owner_claimed" ON "arena_battles" USING btree ("owner_id","claimed_at");--> statement-breakpoint
CREATE INDEX "arena_battles_arena_claimed" ON "arena_battles" USING btree ("arena_id","claimed_at");--> statement-breakpoint
CREATE INDEX "arena_battles_to_notify" ON "arena_battles" USING btree ("claimed_at") WHERE "arena_battles"."claimed_at" is not null and "arena_battles"."champion_notified_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "arena_battles_owner_active" ON "arena_battles" USING btree ("owner_id") WHERE "arena_battles"."claimed_at" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "arenas_owner" ON "arenas" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "arenas_open" ON "arenas" USING btree ("open");--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_battle_points_nonnegative" CHECK ("player_profiles"."battle_points" >= 0);--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_trainer_renown_nonnegative" CHECK ("player_profiles"."trainer_renown" >= 0);--> statement-breakpoint
ALTER TABLE "player_profiles" ADD CONSTRAINT "player_profiles_champion_renown_nonnegative" CHECK ("player_profiles"."champion_renown" >= 0);