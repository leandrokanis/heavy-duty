// Mirror of CorrectWorkoutSetBodySchema in apps/api/src/modules/workouts/workouts.schemas.ts.
export type CorrectWorkoutSetBody = {
  loadG: number
  reps?: number
  seconds?: number
  // Absent keeps the RPE the API stored; null clears it (addendum to ADR-025).
  rpeTenths?: number | null
}
