// Mirror of TodaySchema in apps/api/src/modules/workouts/workouts.schemas.ts.
import type { OneRepMaxInput } from '@heavy-duty/game'

export type ExerciseKind = 'reps' | 'time'

export type LoadSource = 'program' | 'last_workout' | 'one_rep_max'

export type MuscleGroupRef = { slug: string; name: string }

export type PersonalRecord = { reps: number; loadG: number }

// The values of a warm-up set of the last workout of the exercise that had any (ADR-044).
export type LastWarmup = { warmupNumber: number; loadG: number; reps: number }

export type TodayExercise = {
  plannedExerciseId: string
  exercise: { id: string; slug: string; name: string; kind: ExerciseKind }
  sets: number
  targetReps: number | null
  targetSeconds: number | null
  restSeconds: number
  plannedLoadG: number
  loadG: number
  loadSource: LoadSource
  muscleGroups: MuscleGroupRef[]
  records: PersonalRecord[]
  // Absent from a copy of the workout of the day saved on the device before US-F10-02.
  secondaryMuscleGroups?: MuscleGroupRef[]
  // The effort prescription (ADR-043); absent from a copy saved before US-F21-01.
  targetRpeTenths?: number | null
  oneRepMaxMinPermille?: number | null
  oneRepMaxMaxPermille?: number | null
  // null for a timed exercise; the phone freezes it at "Começar" to compute the target load.
  oneRepMaxInput?: OneRepMaxInput | null
  // The warm-up sets before the first work set (ADR-044); absent from a copy saved before US-F21-04.
  warmupSets?: number
  lastWarmups?: LastWarmup[]
  // Back from a pause at the reading (US-F21-06); the phone decides again with the start.
  comeback?: boolean
}

export type TodayDay = {
  letter: string
  label: string | null
  estimatedDurationSeconds: number
  exercises: TodayExercise[]
}

export type Today = {
  program: { id: string; name: string; goal: string } | null
  suggestedLetter: string | null
  days: TodayDay[]
}
