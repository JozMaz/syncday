ALTER TABLE `groups` ADD `owner_plan` text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `habit_logs` ADD `author_id` text;--> statement-breakpoint
ALTER TABLE `habits` ADD `assignee_id` text;--> statement-breakpoint
ALTER TABLE `habits` ADD `group_id` text;--> statement-breakpoint
ALTER TABLE `habits` ADD `author_id` text;