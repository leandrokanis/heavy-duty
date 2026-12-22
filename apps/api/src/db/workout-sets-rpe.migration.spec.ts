import { rmSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { migrateBefore } from '../test/migrations.js'
import { type Database, openDatabase } from './connection.js'
import { runMigrations } from './migrate.js'

const SET_RPE_MIGRATION_INDEX = 21

function givenOldSet(db: Database): void {
  db.$client.exec(`
    INSERT INTO exercises (id, slug, name, kind) VALUES
      ('ex-squat', 'agachamento-livre', 'Agachamento livre', 'reps');
    INSERT INTO programs (id, name, goal, is_active, created_at)
      VALUES ('program-1', 'Programa 1', 'strength', 1, '2026-11-01T00:00:00.000Z');
    INSERT INTO program_days (id, program_id, letter, position) VALUES ('day-a', 'program-1', 'A', 1);
    INSERT INTO planned_exercises
      (id, program_day_id, exercise_id, position, sets, target_reps, target_seconds, load_g,
       rest_seconds, target_rpe_tenths)
    VALUES ('planned-squat', 'day-a', 'ex-squat', 1, 4, 4, NULL, 100000, 180, 80);
    INSERT INTO workouts (id, program_id, program_day_id, letter, started_at)
      VALUES ('workout-1', 'program-1', 'day-a', 'A', '2026-11-20T18:30:00.000Z');
    INSERT INTO workout_sets
      (id, workout_id, exercise_id, planned_exercise_id, set_number, load_g, reps, seconds,
       performed_at, planned_load_g, target_reps, target_seconds, planned_group_sets,
       target_rpe_tenths)
    VALUES
      ('set-squat', 'workout-1', 'ex-squat', 'planned-squat', 1, 102500, 4, NULL,
       '2026-11-20T18:31:00.000Z', 100000, 4, NULL, '{"quadriceps":4}', 80);
  `)
}

type SetRow = {
  id: string
  plannedExerciseId: string | null
  targetRpeTenths: number | null
  rpeTenths: number | null
}

function readSets(db: Database): SetRow[] {
  return db.$client
    .prepare<[], SetRow>(
      `SELECT id, planned_exercise_id AS plannedExerciseId, target_rpe_tenths AS targetRpeTenths,
         rpe_tenths AS rpeTenths FROM workout_sets ORDER BY id`,
    )
    .all()
}

describe('Given a set stored before the RPE of the set (US-F21-02)', () => {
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
    folder = migrateBefore(opened, SET_RPE_MIGRATION_INDEX)
    givenOldSet(opened)
    runMigrations(opened)
    db = opened
    return opened
  }

  describe('When the migration of the RPE of the set runs', () => {
    it('Then the set has no RPE and keeps its target RPE and its planned exercise', () => {
      expect(readSets(migrated())).toEqual([
        {
          id: 'set-squat',
          plannedExerciseId: 'planned-squat',
          targetRpeTenths: 80,
          rpeTenths: null,
        },
      ])
    })
  })

  describe('When a set stores an RPE off the half point', () => {
    it('Then the database refuses it', () => {
      const opened = migrated()
      const store = () =>
        opened.$client.exec(`UPDATE workout_sets SET rpe_tenths = 92 WHERE id = 'set-squat'`)
      expect(store).toThrow(/workout_sets_rpe_tenths_check/)
    })
  })

  describe('When a set stores an RPE of 9.5', () => {
    it('Then the database keeps it', () => {
      const opened = migrated()
      opened.$client.exec(`UPDATE workout_sets SET rpe_tenths = 95 WHERE id = 'set-squat'`)
      expect(readSets(opened)[0]?.rpeTenths).toBe(95)
    })
  })
})
