CREATE TABLE "activities" (
	"id" integer PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"venue_or_place" text,
	"venue_address" text,
	"lat" double precision,
	"lng" double precision,
	"city" text,
	"region" text,
	"country" text,
	"scope" text,
	"time_slot" text,
	"vibe" text,
	"plus_ones_count" integer DEFAULT 0 NOT NULL,
	"used_alias" boolean,
	"anonymous_author" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	"date" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "activity_plus_ones" (
	"activity_id" integer NOT NULL,
	"user_id" integer NOT NULL,
	CONSTRAINT "activity_plus_ones_activity_id_user_id_pk" PRIMARY KEY("activity_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"token" text PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" bigint NOT NULL,
	"expires_at" bigint NOT NULL,
	"last_used_at" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_slots" (
	"user_id" integer NOT NULL,
	"date" text NOT NULL,
	"slot" integer NOT NULL,
	"activity_id" integer NOT NULL,
	CONSTRAINT "user_slots_user_id_date_slot_pk" PRIMARY KEY("user_id","date","slot")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"anonymous_alias" text NOT NULL,
	"use_alias" boolean DEFAULT true NOT NULL,
	"is_guest" boolean DEFAULT false NOT NULL,
	"is_email_verified" boolean,
	"avatar_color" text NOT NULL,
	"city" text,
	"password_hash" text NOT NULL,
	"notifications_enabled" boolean DEFAULT false NOT NULL,
	"notification_settings" jsonb,
	"created_at" timestamp with time zone NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "activities" ADD CONSTRAINT "activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_plus_ones" ADD CONSTRAINT "activity_plus_ones_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_plus_ones" ADD CONSTRAINT "activity_plus_ones_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_slots" ADD CONSTRAINT "user_slots_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_slots" ADD CONSTRAINT "user_slots_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activities_date_idx" ON "activities" USING btree ("date");--> statement-breakpoint
CREATE INDEX "activities_city_date_idx" ON "activities" USING btree ("city","date");--> statement-breakpoint
CREATE INDEX "activities_user_id_idx" ON "activities" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "sessions_user_id_idx" ON "sessions" USING btree ("user_id");