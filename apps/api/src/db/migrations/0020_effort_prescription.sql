CREATE TABLE `informed_one_rep_maxes` (
	`exercise_id` text PRIMARY KEY NOT NULL,
	`one_rep_max_g` integer NOT NULL,
	`informed_at` text NOT NULL,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "informed_one_rep_maxes_one_rep_max_g_check" CHECK("informed_one_rep_maxes"."one_rep_max_g" > 0)
);
--> statement-breakpoint
-- ADR-043: the columns are added in place. Rebuilding planned_exercises inside the migration
-- transaction would fire ON DELETE SET NULL on the sets and skips that point to it.
ALTER TABLE `planned_exercises` ADD COLUMN `target_rpe_tenths` integer CONSTRAINT "planned_exercises_target_rpe_tenths_check" CHECK("target_rpe_tenths" IS NULL OR ("target_rpe_tenths" BETWEEN 10 AND 100 AND "target_rpe_tenths" % 5 = 0));--> statement-breakpoint
ALTER TABLE `planned_exercises` ADD COLUMN `one_rep_max_min_permille` integer;--> statement-breakpoint
ALTER TABLE `planned_exercises` ADD COLUMN `one_rep_max_max_permille` integer CONSTRAINT "planned_exercises_one_rep_max_range_check" CHECK(("one_rep_max_min_permille" IS NULL AND "one_rep_max_max_permille" IS NULL) OR ("one_rep_max_min_permille" IS NOT NULL AND "one_rep_max_max_permille" IS NOT NULL AND "one_rep_max_min_permille" BETWEEN 1 AND 1000 AND "one_rep_max_max_permille" BETWEEN 1 AND 1000 AND "one_rep_max_min_permille" <= "one_rep_max_max_permille"));--> statement-breakpoint
-- Addendum to ADR-033: the target RPE did not exist at the record of the old sets, so it stays null.
ALTER TABLE `workout_sets` ADD COLUMN `target_rpe_tenths` integer CONSTRAINT "workout_sets_target_rpe_tenths_check" CHECK("target_rpe_tenths" IS NULL OR ("target_rpe_tenths" BETWEEN 10 AND 100 AND "target_rpe_tenths" % 5 = 0));
