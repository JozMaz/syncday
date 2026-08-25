ALTER TABLE `checklist_items` ADD `done_on` text;--> statement-breakpoint
ALTER TABLE `schedule_rules` ADD `detail_scope` text DEFAULT 'series' NOT NULL;