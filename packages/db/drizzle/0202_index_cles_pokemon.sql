CREATE INDEX "daycare_slots_parent_a" ON "daycare_slots" USING btree ("parent_a_id") WHERE "daycare_slots"."parent_a_id" is not null;--> statement-breakpoint
CREATE INDEX "daycare_slots_parent_b" ON "daycare_slots" USING btree ("parent_b_id") WHERE "daycare_slots"."parent_b_id" is not null;--> statement-breakpoint
CREATE INDEX "eggs_parent_a" ON "eggs" USING btree ("parent_a_id") WHERE "eggs"."parent_a_id" is not null;--> statement-breakpoint
CREATE INDEX "eggs_parent_b" ON "eggs" USING btree ("parent_b_id") WHERE "eggs"."parent_b_id" is not null;--> statement-breakpoint
CREATE INDEX "eggs_hatched_pokemon" ON "eggs" USING btree ("hatched_pokemon_id") WHERE "eggs"."hatched_pokemon_id" is not null;--> statement-breakpoint
CREATE INDEX "fossil_revivals_pokemon" ON "fossil_revivals" USING btree ("pokemon_id") WHERE "fossil_revivals"."pokemon_id" is not null;