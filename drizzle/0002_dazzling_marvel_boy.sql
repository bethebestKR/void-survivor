ALTER TABLE `scores` ADD `season` integer DEFAULT 2 NOT NULL;--> statement-breakpoint
CREATE INDEX `scores_season_idx` ON `scores` (`season`,"seconds" desc,"created_at" asc);