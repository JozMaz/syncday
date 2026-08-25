CREATE TABLE `activities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`symbol` text NOT NULL,
	`color` text NOT NULL,
	`default_duration_min` integer NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`is_archived` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `activities_sort_idx` ON `activities` (`sort_order`);--> statement-breakpoint
CREATE TABLE `occurrence_overrides` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_id` text NOT NULL,
	`occurrence_date` text NOT NULL,
	`status` text NOT NULL,
	`start_minute` integer,
	`duration_min` integer,
	`activity_id` text,
	`title` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	FOREIGN KEY (`rule_id`) REFERENCES `schedule_rules`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `overrides_occurrence_idx` ON `occurrence_overrides` (`rule_id`,`occurrence_date`);--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` text PRIMARY KEY NOT NULL,
	`rule_id` text NOT NULL,
	`anchor` text DEFAULT 'start' NOT NULL,
	`offset_min` integer NOT NULL,
	`enabled` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	FOREIGN KEY (`rule_id`) REFERENCES `schedule_rules`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `reminders_rule_idx` ON `reminders` (`rule_id`);--> statement-breakpoint
CREATE TABLE `schedule_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`activity_id` text NOT NULL,
	`title` text,
	`notes` text,
	`start_minute` integer NOT NULL,
	`duration_min` integer NOT NULL,
	`freq` text DEFAULT 'none' NOT NULL,
	`interval` integer DEFAULT 1 NOT NULL,
	`by_weekday` integer,
	`by_month_day` integer,
	`start_date` text NOT NULL,
	`until_date` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL,
	FOREIGN KEY (`activity_id`) REFERENCES `activities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `rules_activity_idx` ON `schedule_rules` (`activity_id`);--> statement-breakpoint
CREATE INDEX `rules_window_idx` ON `schedule_rules` (`start_date`,`until_date`);--> statement-breakpoint
CREATE TABLE `user_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`theme_mode` text DEFAULT 'system' NOT NULL,
	`accent_light` text DEFAULT 'blue' NOT NULL,
	`accent_dark` text DEFAULT 'indigo' NOT NULL,
	`week_start` integer DEFAULT 1 NOT NULL,
	`default_reminders` text NOT NULL,
	`quiet_hours_enabled` integer DEFAULT false NOT NULL,
	`quiet_hours_from` integer DEFAULT 1320 NOT NULL,
	`quiet_hours_to` integer DEFAULT 480 NOT NULL,
	`onboarded_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL
);
