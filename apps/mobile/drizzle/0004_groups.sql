CREATE TABLE `group_members` (
	`id` text PRIMARY KEY NOT NULL,
	`group_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text DEFAULT 'member' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `group_members_unique_idx` ON `group_members` (`group_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `group_members_group_idx` ON `group_members` (`group_id`);--> statement-breakpoint
CREATE TABLE `groups` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`owner_id` text NOT NULL,
	`event_policy` text DEFAULT 'everyone' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text,
	`first_name` text,
	`last_name` text,
	`avatar_url` text,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
ALTER TABLE `activities` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `activities` ADD `author_id` text;--> statement-breakpoint
ALTER TABLE `checklist_items` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `checklist_items` ADD `author_id` text;--> statement-breakpoint
ALTER TABLE `occurrence_overrides` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `occurrence_overrides` ADD `author_id` text;--> statement-breakpoint
ALTER TABLE `schedule_rules` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `schedule_rules` ADD `author_id` text;