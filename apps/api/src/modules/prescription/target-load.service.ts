import { type OneRepMaxRange, PRESCRIPTION_CONFIG, prescribedLoadGOf } from '@heavy-duty/game'
import type { Database } from '../../db/connection.js'
import { oneRepMaxInputOf } from './one-rep-max.service.js'

export type PrescribedExercise = OneRepMaxRange & {
  exerciseId: string
  kind: 'reps' | 'time'
  loadG: number
}

// The planned load the set freezes: the target load at the start of the workout for an exercise
// with a range and a one rep max, the load of the program otherwise (addendum to ADR-033).
export function plannedLoadAtRecord(
  db: Database,
  planned: PrescribedExercise,
  workoutStartedAt: string,
): number {
  if (planned.kind !== 'reps' || planned.oneRepMaxMinPermille === null) return planned.loadG
  const targetLoadG = prescribedLoadGOf(
    planned,
    oneRepMaxInputOf(db, planned.exerciseId),
    Date.parse(workoutStartedAt),
    PRESCRIPTION_CONFIG,
  )
  return targetLoadG ?? planned.loadG
}
