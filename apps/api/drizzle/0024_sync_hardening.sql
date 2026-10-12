ALTER TABLE "focus_sessions" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "habit_logs" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "habits" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "activities" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "checklist_items" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "event_responses" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "group_notes" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "occurrence_marks" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "occurrence_overrides" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "reminders" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "schedule_rules" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "user_settings" ADD COLUMN "client_updated_at" timestamp with time zone DEFAULT now() NOT NULL;--> statement-breakpoint
UPDATE "activities" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "schedule_rules" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "occurrence_overrides" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "checklist_items" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "habits" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "habit_logs" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "event_responses" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "group_notes" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "reminders" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "user_settings" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "occurrence_marks" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "focus_sessions" SET "created_at" = LEAST("created_at", now()), "updated_at" = LEAST("updated_at", now()), "client_updated_at" = LEAST("updated_at", now());--> statement-breakpoint
UPDATE "activities" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "schedule_rules" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "occurrence_overrides" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "checklist_items" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "habits" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "habit_logs" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "event_responses" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
UPDATE "group_notes" SET "author_id" = "user_id" WHERE "author_id" IS NULL;--> statement-breakpoint
DELETE FROM "user_settings" s WHERE s."id" <> s."user_id" AND (
  EXISTS (SELECT 1 FROM "user_settings" o WHERE o."id" = s."user_id")
  OR EXISTS (
    SELECT 1 FROM "user_settings" o
    WHERE o."user_id" = s."user_id" AND o."id" <> o."user_id" AND (o."updated_at", o."id") > (s."updated_at", s."id")
  )
);--> statement-breakpoint
UPDATE "user_settings" SET "id" = "user_id", "updated_at" = now(), "client_updated_at" = now() WHERE "id" <> "user_id";
