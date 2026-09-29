ALTER TABLE `group_members` ADD `share_busy` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `groups` ADD `work_from` integer;--> statement-breakpoint
ALTER TABLE `groups` ADD `work_to` integer;