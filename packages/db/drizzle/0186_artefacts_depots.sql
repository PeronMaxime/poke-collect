CREATE TABLE "item_deposits" (
	"owner_id" text NOT NULL,
	"item_id" text NOT NULL,
	"deposited_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "item_deposits_owner_id_item_id_pk" PRIMARY KEY("owner_id","item_id")
);
--> statement-breakpoint
ALTER TABLE "collections" ADD COLUMN "item_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "item_deposits" ADD CONSTRAINT "item_deposits_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;