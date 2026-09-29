CREATE TABLE `occurrence_marks` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_id` text NOT NULL,
	`occurrence_date` text NOT NULL,
	`outcome` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `marks_occurrence_idx` ON `occurrence_marks` (`rule_id`,`occurrence_date`);--> statement-breakpoint
ALTER TABLE `occurrence_overrides` ADD `priority` text;--> statement-breakpoint
ALTER TABLE `schedule_rules` ADD `priority` text DEFAULT 'none' NOT NULL;