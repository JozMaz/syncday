UPDATE `checklist_items` SET `done_on` = `occurrence_date` WHERE `done` = 1 AND `occurrence_date` IS NOT NULL;--> statement-breakpoint
UPDATE `checklist_items` SET `done_on` = (SELECT `start_date` FROM `schedule_rules` WHERE `schedule_rules`.`id` = `checklist_items`.`rule_id`) WHERE `done` = 1 AND `occurrence_date` IS NULL;--> statement-breakpoint
ALTER TABLE `checklist_items` DROP COLUMN `done`;