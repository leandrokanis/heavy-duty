CREATE TABLE `workout_warmup_sets` (
	`id` text PRIMARY KEY NOT NULL,
	`workout_id` text NOT NULL,
	`exercise_id` text NOT NULL,
	`planned_exercise_id` text,
	`warmup_number` integer NOT NULL,
	`load_g` integer NOT NULL,
	`reps` integer NOT NULL,
	`performed_at` text NOT NULL,
	FOREIGN KEY (`workout_id`) REFERENCES `workouts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`planned_exercise_id`) REFERENCES `planned_exercises`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "workout_warmup_sets_warmup_number_check" CHECK("workout_warmup_sets"."warmup_number" >= 1),
	CONSTRAINT "workout_warmup_sets_load_g_check" CHECK("workout_warmup_sets"."load_g" >= 0),
	CONSTRAINT "workout_warmup_sets_reps_check" CHECK("workout_warmup_sets"."reps" >= 1)
);
--> statement-breakpoint
CREATE INDEX `workout_warmup_sets_exercise_idx` ON `workout_warmup_sets` (`exercise_id`);--> statement-breakpoint
CREATE INDEX `workout_warmup_sets_planned_exercise_idx` ON `workout_warmup_sets` (`planned_exercise_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `workout_warmup_sets_workout_exercise_number_unique` ON `workout_warmup_sets` (`workout_id`,`exercise_id`,`warmup_number`);--> statement-breakpoint
-- ADR-044: the column is added in place. Rebuilding planned_exercises inside the migration
-- transaction would fire ON DELETE SET NULL on the sets and skips that point to it.
ALTER TABLE `planned_exercises` ADD COLUMN `warmup_sets` integer DEFAULT 0 NOT NULL CONSTRAINT "planned_exercises_warmup_sets_check" CHECK("warmup_sets" BETWEEN 0 AND 10 AND ("warmup_sets" = 0 OR "target_reps" IS NOT NULL));
