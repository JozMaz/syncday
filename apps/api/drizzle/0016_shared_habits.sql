ALTER TABLE "habit_logs" ADD COLUMN "group_id" text;--> statement-breakpoint
ALTER TABLE "habit_logs" ADD COLUMN "author_id" text;--> statement-breakpoint
ALTER TABLE "habits" ADD COLUMN "assignee_id" text;--> statement-breakpoint
ALTER TABLE "habits" ADD COLUMN "group_id" text;--> statement-breakpoint
ALTER TABLE "habits" ADD COLUMN "author_id" text;--> statement-breakpoint
ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habit_logs" ADD CONSTRAINT "habit_logs_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habits" ADD CONSTRAINT "habits_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "habits" ADD CONSTRAINT "habits_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "habit_logs_group_updated_idx" ON "habit_logs" USING btree ("group_id","updated_at");--> statement-breakpoint
CREATE INDEX "habits_group_updated_idx" ON "habits" USING btree ("group_id","updated_at");--> statement-breakpoint
UPDATE "groups" SET "updated_at" = now();