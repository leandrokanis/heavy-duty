import { type OneRepMaxRange, PRESCRIPTION_CONFIG, prescribedLoadGOf } from '@heavy-duty/game'
import type { Database } from '../../db/connection.js'
import { oneRepMaxInputOf } from './one-rep-max.service.js'
import { listWorkoutWorkSets } from './work-set.repository.js'

export type PrescribedExercise = OneRepMaxRange & {
  exerciseId: string
  kind: 'reps' | 'time'
  loadG: number
}

// The set being recorded: its workout and its instant.
export type RecordedSetRef = { workoutId: string; performedAt: string }

// The planned load the set freezes: the target load at the start of the workout for an exercise
// with a range and a one rep max, the load of the program otherwise (addendum to ADR-033). In a
// comeback, the sets of the workout recorded before this one set the target load (ADR-043).
export function plannedLoadAtRecord(
  db: Database,
  planned: PrescribedExercise,
  workoutStartedAt: string,
  set: RecordedSetRef,
): number {
  if (planned.kind !== 'reps' || planned.oneRepMaxMinPermille === null) return planned.loadG
  const targetLoadG = prescribedLoadGOf(
    planned,
    oneRepMaxInputOf(db, planned.exerciseId, workoutStartedAt),
    Date.parse(workoutStartedAt),
    PRESCRIPTION_CONFIG,
    listWorkoutWorkSets(db, set.workoutId, planned.exerciseId, set.performedAt),
  )
  return targetLoadG ?? planned.loadG
}
