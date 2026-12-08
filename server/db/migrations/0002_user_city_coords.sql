ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "city_region" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "city_country" text;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "city_lat" double precision;
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "city_lng" double precision;
