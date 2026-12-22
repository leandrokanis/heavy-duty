// Mirror of RecordWarmupSetBodySchema in apps/api/src/modules/workouts/workouts.schemas.ts (ADR-044).
export type RecordWarmupSetBody = {
  id: string
  workout: { programId: string; letter: string; startedAt: string }
  plannedExerciseId: string
  exerciseId: string
  warmupNumber: number
  loadG: number
  reps: number
  performedAt: string
}
