ALTER TABLE `user_settings` ADD `briefing_minute` integer;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `review_minute` integer;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `theme_id` text DEFAULT 'default' NOT NULL;