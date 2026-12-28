CREATE TABLE "user_devices" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"platform" text NOT NULL,
	"model" text DEFAULT '' NOT NULL,
	"os_version" text,
	"app_version" text,
	"app_build" text,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_devices" ADD CONSTRAINT "user_devices_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_devices_user_model_idx" ON "user_devices" USING btree ("user_id","platform","model");--> statement-breakpoint
CREATE INDEX "user_devices_seen_idx" ON "user_devices" USING btree ("user_id","last_seen_at");