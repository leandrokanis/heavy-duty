import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { migrateBefore } from '../test/migrations.js'
import { type Database, openDatabase } from './connection.js'
import { runMigrations } from './migrate.js'

const EFFORT_MIGRATION_INDEX = 20

function givenOldProgramAndSets(db: Database): void {
  db.$client.exec(`
    INSERT INTO exercises (id, slug, name, kind) VALUES
      ('ex-squat', 'agachamento-livre', 'Agachamento livre', 'reps'),
      ('ex-plank', 'prancha', 'Prancha', 'time');
    INSERT INTO programs (id, name, goal, is_active, created_at)
      VALUES ('program-1', 'Programa 1', 'strength', 1, '2026-11-01T00:00:00.000Z');
    INSERT INTO program_days (id, program_id, letter, position) VALUES ('day-a', 'program-1', 'A', 1);
    INSERT INTO planned_exercises
      (id, program_day_id, exercise_id, position, sets, target_reps, target_seconds, load_g, rest_seconds)
    VALUES
      ('planned-squat', 'day-a', 'ex-squat', 1, 4, 4, NULL, 100000, 180),
      ('planned-plank', 'day-a', 'ex-plank', 2, 2, NULL, 60, 0, 60);
    INSERT INTO workouts (id, program_id, program_day_id, letter, started_at)
      VALUES ('workout-1', 'program-1', 'day-a', 'A', '2026-11-20T18:30:00.000Z');
    INSERT INTO workout_sets
      (id, workout_id, exercise_id, planned_exercise_id, set_number, load_g, reps, seconds,
       performed_at, planned_load_g, target_reps, target_seconds, planned_group_sets)
    VALUES
      ('set-squat', 'workout-1', 'ex-squat', 'planned-squat', 1, 102500, 4, NULL,
       '2026-11-20T18:31:00.000Z', 100000, 4, NULL, '{"quadriceps":4}');
  `)
}

type SetRow = {
  id: string
  loadG: number
  plannedLoadG: number | null
  targetReps: number | null
  targetRpeTenths: number | null
}

function readSets(db: Database): SetRow[] {
  return db.$client
    .prepare<[], SetRow>(
      `SELECT id, load_g AS loadG, planned_load_g AS plannedLoadG, target_reps AS targetReps,
         target_rpe_tenths AS targetRpeTenths FROM workout_sets ORDER BY id`,
    )
    .all()
}

type PlannedRow = {
  id: string
  loadG: number
  targetRpeTenths: number | null
  oneRepMaxMinPermille: number | null
  oneRepMaxMaxPermille: number | null
}

function readPlanned(db: Database): PlannedRow[] {
  return db.$client
    .prepare<[], PlannedRow>(
      `SELECT id, load_g AS loadG, target_rpe_tenths AS targetRpeTenths,
         one_rep_max_min_permille AS oneRepMaxMinPermille,
         one_rep_max_max_permille AS oneRepMaxMaxPermille
       FROM planned_exercises ORDER BY id`,
    )
    .all()
}

describe('Given a program and sets stored before the effort prescription (ADR-043)', () => {
  let db: Database | undefined
  let folder: string | undefined

  afterEach(() => {
    db?.$client.close()
    if (folder) rmSync(folder, { recursive: true, force: true })
    db = undefined
    folder = undefined
  })

  function migrated(): Database {
    const opened = openDatabase(':memory:')
    folder = migrateBefore(opened, EFFORT_MIGRATION_INDEX)
    givenOldProgramAndSets(opened)
    runMigrations(opened)
    db = opened
    return opened
  }

  describe('When the migration of the effort prescription runs', () => {
    it('Then the sets keep their plan and have no target RPE', () => {
      expect(readSets(migrated())).toEqual([
        {
          id: 'set-squat',
          loadG: 102500,
          plannedLoadG: 100000,
          targetReps: 4,
          targetRpeTenths: null,
        },
      ])
    })

    it('Then the sets keep the link to their planned exercise', () => {
      const rows = migrated()
        .$client.prepare<[], { plannedExerciseId: string | null }>(
          'SELECT planned_exercise_id AS plannedExerciseId FROM workout_sets',
        )
        .all()
      expect(rows).toEqual([{ plannedExerciseId: 'planned-squat' }])
    })

    it('Then the planned exercises keep their load and have no target RPE nor range', () => {
      expect(readPlanned(migrated())).toEqual([
        {
          id: 'planned-plank',
          loadG: 0,
          targetRpeTenths: null,
          oneRepMaxMinPermille: null,
          oneRepMaxMaxPermille: null,
        },
        {
          id: 'planned-squat',
          loadG: 100000,
          targetRpeTenths: null,
          oneRepMaxMinPermille: null,
          oneRepMaxMaxPermille: null,
        },
      ])
    })
  })

  describe('When a planned exercise stores a target RPE off the half point', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(
          `UPDATE planned_exercises SET target_rpe_tenths = 72 WHERE id = 'planned-squat'`,
        )
      expect(store).toThrow(/planned_exercises_target_rpe_tenths_check/)
    })
  })

  describe('When a planned exercise stores only one bound of the range', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(
          `UPDATE planned_exercises SET one_rep_max_min_permille = 750 WHERE id = 'planned-squat'`,
        )
      expect(store).toThrow(/planned_exercises_one_rep_max_range_check/)
    })
  })

  describe('When an informed one rep max of zero is stored', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(
          `INSERT INTO informed_one_rep_maxes (exercise_id, one_rep_max_g, informed_at)
             VALUES ('ex-squat', 0, '2026-12-21T10:00:00.000Z')`,
        )
      expect(store).toThrow(/informed_one_rep_maxes_one_rep_max_g_check/)
    })
  })
})
