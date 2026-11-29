import { recordSetIdsOf } from './personal-records'
import type { ExerciseKind, TodayExercise } from './today.types'
import type { RecordWorkoutSetBody } from './workout-set.types'

export type DoneSet = RecordWorkoutSetBody & { record: boolean }

export type DoneExercise = {
  plannedExerciseId: string
  name: string
  kind: ExerciseKind
  sets: DoneSet[]
  // Load × reps of the sets; a timed exercise adds seconds apart, out of the volume (D46).
  volumeG: number
  seconds: number
}

// The exercises with a recorded set, in program order, for the summary of the finished workout
// (US-F03-10, D110).
export function doneExercisesOf(
  exercises: readonly TodayExercise[],
  recorded: readonly RecordWorkoutSetBody[],
): DoneExercise[] {
  const recordIds = recordSetIdsOf(exercises, recorded)
  return exercises.flatMap((planned) => {
    const sets = recorded
      .filter(({ plannedExerciseId }) => plannedExerciseId === planned.plannedExerciseId)
      .map((set) => ({ ...set, record: recordIds.has(set.id) }))
    if (sets.length === 0) return []
    return [
      {
        plannedExerciseId: planned.plannedExerciseId,
        name: planned.exercise.name,
        kind: planned.exercise.kind,
        sets,
        volumeG: sets.reduce((total, { loadG, reps }) => total + loadG * (reps ?? 0), 0),
        seconds: sets.reduce((total, { seconds }) => total + (seconds ?? 0), 0),
      },
    ]
  })
}
