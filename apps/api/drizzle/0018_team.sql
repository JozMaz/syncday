ALTER TABLE "group_members" ADD COLUMN "share_busy" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "work_from" integer;--> statement-breakpoint
ALTER TABLE "groups" ADD COLUMN "work_to" integer;