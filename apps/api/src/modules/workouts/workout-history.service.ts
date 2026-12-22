import type { Database } from '../../db/connection.js'
import { MAX_WORKOUT_RANGE_DAYS, parseUtcRange } from './utc-range.js'
import {
  findHistoryWorkoutRow,
  type HistorySetRow,
  type HistorySkipRow,
  type HistoryWarmupSetRow,
  type HistoryWorkoutRow,
  listSetsOfWorkouts,
  listSkipsOfWorkouts,
  listWarmupSetsOfWorkouts,
  listWorkoutRowsStartedBetween,
} from './workout-history.repository.js'
import type {
  HistoryExercise,
  HistoryWorkout,
  ListWorkoutsQuery,
  WorkoutHistory,
} from './workouts.schemas.js'

export function listWorkouts(db: Database, query: ListWorkoutsQuery): WorkoutHistory {
  const { from, to } = parseUtcRange(query, MAX_WORKOUT_RANGE_DAYS)
  const rows = listWorkoutRowsStartedBetween(db, from, to)
  if (rows.length === 0) {
    return { workouts: [] }
  }
  const workoutIds = rows.map((row) => row.id)
  const sets = listSetsOfWorkouts(db, workoutIds)
  const skips = listSkipsOfWorkouts(db, workoutIds)
  const warmups = listWarmupSetsOfWorkouts(db, workoutIds)
  return { workouts: rows.map((row) => toHistoryWorkout(row, sets, warmups, skips)) }
}

export type WorkoutSnapshot = { workout: HistoryWorkout; skippedExerciseIds: string[] }

// The history shape of one workout, plus every skipped exercise, even one that was done later.
export function findWorkoutSnapshot(db: Database, workoutId: string): WorkoutSnapshot | undefined {
  const row = findHistoryWorkoutRow(db, workoutId)
  if (!row) {
    return undefined
  }
  const sets = listSetsOfWorkouts(db, [workoutId])
  const skips = listSkipsOfWorkouts(db, [workoutId])
  const warmups = listWarmupSetsOfWorkouts(db, [workoutId])
  return {
    workout: toHistoryWorkout(row, sets, warmups, skips),
    skippedExerciseIds: skips.map((skip) => skip.exercise.id).sort(),
  }
}

function toHistoryWorkout(
  row: HistoryWorkoutRow,
  allSets: HistorySetRow[],
  allWarmups: HistoryWarmupSetRow[],
  allSkips: HistorySkipRow[],
): HistoryWorkout {
  const sets = allSets.filter((set) => set.workoutId === row.id)
  const warmups = allWarmups.filter((warmup) => warmup.workoutId === row.id)
  const doneExerciseIds = new Set(sets.map((set) => set.exercise.id))
  return {
    id: row.id,
    program: { id: row.programId, name: row.programName },
    letter: row.letter,
    label: row.label,
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    endReason: row.endReason,
    exercises: groupByExercise(sets, warmups),
    // A skipped exercise that was done later is not left out.
    leftOut: allSkips
      .filter((skip) => skip.workoutId === row.id && !doneExerciseIds.has(skip.exercise.id))
      .map((skip) => skip.exercise),
  }
}

// The items come by time, so each exercise enters at its first warm-up or set; inside it, the
// warm-up sets apart from the work sets, each by its number (ADR-044).
function groupByExercise(sets: HistorySetRow[], warmups: HistoryWarmupSetRow[]): HistoryExercise[] {
  const items = [
    ...warmups.map((warmup) => ({ performedAt: warmup.performedAt, warmup })),
    ...sets.map((set) => ({ performedAt: set.performedAt, set })),
  ].sort((a, b) => a.performedAt.localeCompare(b.performedAt))
  const byExercise = new Map<string, HistoryExercise>()
  for (const item of items) {
    const { exercise } = 'set' in item ? item.set : item.warmup
    const entry = byExercise.get(exercise.id) ?? { exercise, sets: [], warmupSets: [] }
    if ('set' in item) {
      const { workoutId: _workoutId, exercise: _exercise, ...set } = item.set
      entry.sets.push(set)
    } else {
      const { workoutId: _workoutId, exercise: _exercise, ...warmup } = item.warmup
      entry.warmupSets.push(warmup)
    }
    byExercise.set(exercise.id, entry)
  }
  const grouped = [...byExercise.values()]
  for (const entry of grouped) {
    entry.sets.sort((a, b) => a.setNumber - b.setNumber)
    entry.warmupSets.sort((a, b) => a.warmupNumber - b.warmupNumber)
  }
  return grouped
}
