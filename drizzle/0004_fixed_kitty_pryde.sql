ALTER TABLE `scores` ADD `difficulty` text DEFAULT 'normal' NOT NULL;--> statement-breakpoint
CREATE INDEX `scores_mode_idx` ON `scores` (`season`,`difficulty`,"seconds" desc,"created_at" asc);