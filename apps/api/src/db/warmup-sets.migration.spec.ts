import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { migrateBefore } from '../test/migrations.js'
import { type Database, openDatabase } from './connection.js'
import { runMigrations } from './migrate.js'

const WARMUP_MIGRATION_INDEX = 22

function givenOldProgramAndWorkout(db: Database): void {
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
      ('planned-squat', 'day-a', 'ex-squat', 1, 1, 4, NULL, 100000, 180),
      ('planned-plank', 'day-a', 'ex-plank', 2, 2, NULL, 60, 0, 60);
    INSERT INTO workouts (id, program_id, program_day_id, letter, started_at)
      VALUES ('workout-1', 'program-1', 'day-a', 'A', '2026-11-20T18:30:00.000Z');
    INSERT INTO workout_sets
      (id, workout_id, exercise_id, planned_exercise_id, set_number, load_g, reps, seconds,
       performed_at, planned_load_g, target_reps, target_seconds, planned_group_sets)
    VALUES
      ('set-squat', 'workout-1', 'ex-squat', 'planned-squat', 1, 102500, 4, NULL,
       '2026-11-20T18:35:00.000Z', 100000, 4, NULL, '{"quadriceps":1}');
  `)
}

function insertWarmup(db: Database, id: string, warmupNumber: number): void {
  db.$client.exec(`
    INSERT INTO workout_warmup_sets
      (id, workout_id, exercise_id, planned_exercise_id, warmup_number, load_g, reps, performed_at)
    VALUES
      ('${id}', 'workout-1', 'ex-squat', 'planned-squat', ${warmupNumber}, 40000, 8,
       '2026-11-20T18:31:00.000Z')
  `)
}

function countWarmups(db: Database): number {
  return (
    db.$client
      .prepare<[], { count: number }>('SELECT count(*) AS count FROM workout_warmup_sets')
      .get() as { count: number }
  ).count
}

describe('Given a program and a workout stored before the warm-up sets (ADR-044)', () => {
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
    folder = migrateBefore(opened, WARMUP_MIGRATION_INDEX)
    givenOldProgramAndWorkout(opened)
    runMigrations(opened)
    db = opened
    return opened
  }

  describe('When the migration of the warm-up sets runs', () => {
    it('Then every planned exercise has no warm-up set', () => {
      const rows = migrated()
        .$client.prepare<[], { id: string; warmupSets: number }>(
          'SELECT id, warmup_sets AS warmupSets FROM planned_exercises ORDER BY id',
        )
        .all()
      expect(rows).toEqual([
        { id: 'planned-plank', warmupSets: 0 },
        { id: 'planned-squat', warmupSets: 0 },
      ])
    })

    it('Then the work sets keep the link to their planned exercise', () => {
      const rows = migrated()
        .$client.prepare<[], { plannedExerciseId: string | null }>(
          'SELECT planned_exercise_id AS plannedExerciseId FROM workout_sets',
        )
        .all()
      expect(rows).toEqual([{ plannedExerciseId: 'planned-squat' }])
    })
  })

  describe('When a planned exercise stores more than 10 warm-up sets', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(
          `UPDATE planned_exercises SET warmup_sets = 11 WHERE id = 'planned-squat'`,
        )
      expect(store).toThrow(/planned_exercises_warmup_sets_check/)
    })
  })

  describe('When a timed planned exercise stores a warm-up set', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(
          `UPDATE planned_exercises SET warmup_sets = 1 WHERE id = 'planned-plank'`,
        )
      expect(store).toThrow(/planned_exercises_warmup_sets_check/)
    })
  })

  describe('When the same warm-up number of the exercise is stored twice in the workout', () => {
    it('Then the database refuses the second one', () => {
      const opened = migrated()
      insertWarmup(opened, 'warmup-1', 1)
      expect(() => insertWarmup(opened, 'warmup-2', 1)).toThrow(/UNIQUE/)
    })
  })

  describe('When the workout of a warm-up set is deleted', () => {
    it('Then the warm-up set goes with it', () => {
      const opened = migrated()
      insertWarmup(opened, 'warmup-1', 1)
      opened.$client.exec(`DELETE FROM workouts WHERE id = 'workout-1'`)
      expect(countWarmups(opened)).toBe(0)
    })
  })
})
