import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { API_DATABASE_PATH } from './api-server.js'

export type WorkoutSetInput = {
  exerciseSlug: string
  loadG: number
  reps?: number
  seconds?: number
  // Defaults to the position of the set in the whole workout.
  setNumber?: number
  rpeTenths?: number | null
}

export type RecordedWorkout = {
  letter: string
  startedAt: string
  sets: { exerciseSlug: string; loadG: number; reps: number | null; seconds: number | null }[]
}

const STARTED_AT = '2026-11-20T18:30:00.000Z'

// The route of US-F03-02 refuses workouts in the past and sets without a planned
// exercise, so fixture workouts go straight to the API database.
function withDatabase<T>(action: (db: DatabaseSync) => T): T {
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA foreign_keys = ON')
    db.exec('PRAGMA busy_timeout = 5000')
    return action(db)
  } finally {
    db.close()
  }
}

// The planned sets of each primary group of the exercise in the letter, as the set route stores
// them (addendum to ADR-033), in JSON.
function plannedGroupSetsOf(db: DatabaseSync, programDayId: string, exerciseId: string): string {
  const rows = db
    .prepare(
      `SELECT mg.slug AS slug, (
         SELECT coalesce(sum(pe.sets), 0) FROM planned_exercises pe
         WHERE pe.program_day_id = ? AND EXISTS (
           SELECT 1 FROM exercise_muscles em2 JOIN muscles m2 ON m2.id = em2.muscle_id
           WHERE em2.exercise_id = pe.exercise_id AND em2.role = 'primary'
             AND m2.muscle_group_id = mg.id)) AS sets
       FROM muscle_groups mg
       WHERE mg.id IN (
         SELECT m.muscle_group_id FROM exercise_muscles em JOIN muscles m ON m.id = em.muscle_id
         WHERE em.exercise_id = ? AND em.role = 'primary')`,
    )
    .all(programDayId, exerciseId) as { slug: string; sets: number }[]
  return JSON.stringify(Object.fromEntries(rows.map(({ slug, sets }) => [slug, sets])))
}

export function recordWorkout(
  programId: string,
  letter: string,
  sets: readonly WorkoutSetInput[],
  startedAt: string = STARTED_AT,
): string {
  return withDatabase((db) => {
    const workoutId = randomUUID()
    db.exec('BEGIN IMMEDIATE')
    try {
      const day = db
        .prepare('SELECT id FROM program_days WHERE program_id = ? AND letter = ?')
        .get(programId, letter) as { id: string } | undefined
      db.prepare(
        'INSERT INTO workouts (id, program_id, program_day_id, letter, started_at) VALUES (?, ?, ?, ?, ?)',
      ).run(workoutId, programId, day?.id ?? null, letter, startedAt)
      sets.forEach((set, index) => {
        const exercise = db
          .prepare('SELECT id FROM exercises WHERE slug = ?')
          .get(set.exerciseSlug) as { id: string } | undefined
        if (!exercise) {
          throw new Error(`Exercise "${set.exerciseSlug}" is not registered`)
        }
        // The set stores the plan of its exercise, as the set route does (ADR-033).
        const planned = db
          .prepare(
            `SELECT id, load_g AS loadG, target_reps AS targetReps, target_seconds AS targetSeconds
               FROM planned_exercises WHERE program_day_id = ? AND exercise_id = ?`,
          )
          .get(day?.id ?? null, exercise.id) as
          | { id: string; loadG: number; targetReps: number | null; targetSeconds: number | null }
          | undefined
        db.prepare(
          `INSERT INTO workout_sets
             (id, workout_id, exercise_id, planned_exercise_id, set_number, load_g, reps, seconds,
              performed_at, planned_load_g, target_reps, target_seconds, planned_group_sets,
              rpe_tenths)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          randomUUID(),
          workoutId,
          exercise.id,
          planned?.id ?? null,
          set.setNumber ?? index + 1,
          set.loadG,
          set.reps ?? null,
          set.seconds ?? null,
          startedAt,
          planned?.loadG ?? null,
          planned?.targetReps ?? null,
          planned?.targetSeconds ?? null,
          day ? plannedGroupSetsOf(db, day.id, exercise.id) : null,
          set.rpeTenths ?? null,
        )
      })
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
    return workoutId
  })
}

export function finishWorkout(
  workoutId: string,
  finishedAt: string,
  endReason: 'completed' | 'ended_early',
): void {
  withDatabase((db) => {
    db.prepare('UPDATE workouts SET finished_at = ?, end_reason = ? WHERE id = ?').run(
      finishedAt,
      endReason,
      workoutId,
    )
  })
}

export function readWorkout(workoutId: string): RecordedWorkout | undefined {
  return withDatabase((db) => {
    const workout = db
      .prepare('SELECT letter, started_at AS startedAt FROM workouts WHERE id = ?')
      .get(workoutId) as { letter: string; startedAt: string } | undefined
    if (!workout) {
      return undefined
    }
    const sets = db
      .prepare(
        `SELECT e.slug AS exerciseSlug, s.load_g AS loadG, s.reps AS reps, s.seconds AS seconds
           FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
          WHERE s.workout_id = ? ORDER BY s.set_number`,
      )
      .all(workoutId) as RecordedWorkout['sets']
    return { letter: workout.letter, startedAt: workout.startedAt, sets }
  })
}

export type RecordedSetRow = {
  id: string
  exerciseSlug: string
  setNumber: number
  loadG: number
  reps: number | null
  seconds: number | null
}

export function readWorkoutSets(workoutId: string): RecordedSetRow[] {
  return withDatabase(
    (db) =>
      db
        .prepare(
          `SELECT s.id AS id, e.slug AS exerciseSlug, s.set_number AS setNumber, s.load_g AS loadG,
                  s.reps AS reps, s.seconds AS seconds
             FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
            WHERE s.workout_id = ? ORDER BY s.set_number`,
        )
        .all(workoutId) as RecordedSetRow[],
  )
}

// The e2e database is thrown away on every run, so the workout of the day scenarios
// start from an empty history instead of the fixture workouts of US-F02-02.
export function clearWorkouts(): void {
  withDatabase((db) => {
    db.exec('DELETE FROM workout_skips')
    db.exec('DELETE FROM workouts')
  })
}

export function deactivatePrograms(): void {
  withDatabase((db) => {
    db.exec('UPDATE programs SET is_active = 0 WHERE is_active = 1')
  })
}

// The id of the only workout in the database, for scenarios where the page, not the test, created it.
export function readOnlyWorkoutId(): string | undefined {
  return withDatabase((db) => {
    const rows = db.prepare('SELECT id FROM workouts').all() as { id: string }[]
    return rows.length === 1 ? rows[0]?.id : undefined
  })
}

export function countWorkouts(): number {
  return withDatabase(
    (db) => (db.prepare('SELECT COUNT(*) AS total FROM workouts').get() as { total: number }).total,
  )
}

export function readWorkoutSetInstants(workoutId: string): string[] {
  return withDatabase((db) =>
    (
      db
        .prepare(
          'SELECT performed_at AS performedAt FROM workout_sets WHERE workout_id = ? ORDER BY set_number',
        )
        .all(workoutId) as { performedAt: string }[]
    ).map(({ performedAt }) => performedAt),
  )
}

export type RecordedWorkoutEnd = { finishedAt: string | null; endReason: string | null }

export function readWorkoutEnd(workoutId: string): RecordedWorkoutEnd | undefined {
  return withDatabase(
    (db) =>
      db
        .prepare(
          'SELECT finished_at AS finishedAt, end_reason AS endReason FROM workouts WHERE id = ?',
        )
        .get(workoutId) as RecordedWorkoutEnd | undefined,
  )
}

export type RecordedSkip = { exerciseSlug: string; skippedAt: string }

export function readWorkoutSkips(workoutId: string): RecordedSkip[] {
  return withDatabase(
    (db) =>
      db
        .prepare(
          `SELECT e.slug AS exerciseSlug, k.skipped_at AS skippedAt
             FROM workout_skips k JOIN exercises e ON e.id = k.exercise_id
            WHERE k.workout_id = ? ORDER BY e.slug`,
        )
        .all(workoutId) as RecordedSkip[],
  )
}
