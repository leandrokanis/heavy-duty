-- US-F21-02: the column is added in place, like the 0020, so the sets keep their rows and links.
ALTER TABLE `workout_sets` ADD COLUMN `rpe_tenths` integer CONSTRAINT "workout_sets_rpe_tenths_check" CHECK("rpe_tenths" IS NULL OR ("rpe_tenths" BETWEEN 10 AND 100 AND "rpe_tenths" % 5 = 0));
