CREATE TABLE `focus_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`activity_id` text,
	`rule_id` text,
	`date` text NOT NULL,
	`started_at` text NOT NULL,
	`minutes` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	`sync_status` text DEFAULT 'pending' NOT NULL
);
