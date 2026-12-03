CREATE TABLE "held_item_stock" (
	"owner_id" text NOT NULL,
	"item_id" text NOT NULL,
	"level" smallint NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "held_item_stock_owner_id_item_id_level_pk" PRIMARY KEY("owner_id","item_id","level"),
	CONSTRAINT "held_item_stock_level" CHECK ("held_item_stock"."level" >= 2),
	CONSTRAINT "held_item_stock_quantity_nonnegative" CHECK ("held_item_stock"."quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "pokemon" ADD COLUMN "held_item_id" text;--> statement-breakpoint
ALTER TABLE "pokemon" ADD COLUMN "held_item_level" smallint;--> statement-breakpoint
ALTER TABLE "held_item_stock" ADD CONSTRAINT "held_item_stock_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pokemon" ADD CONSTRAINT "pokemon_held_item_level" CHECK (("pokemon"."held_item_id" IS NULL AND "pokemon"."held_item_level" IS NULL) OR ("pokemon"."held_item_id" IS NOT NULL AND "pokemon"."held_item_level" >= 1));