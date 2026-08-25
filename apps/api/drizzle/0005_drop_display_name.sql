UPDATE "users" SET "first_name" = "display_name" WHERE "first_name" IS NULL AND "display_name" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "display_name";