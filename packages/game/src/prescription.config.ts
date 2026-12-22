// Starting values of the effort prescription (ADR-043); the PRD records the feature in D114.
export const PRESCRIPTION_CONFIG = {
  // The load step of the drag adjust: the target load is a multiple of it.
  loadStepG: 2500,
  // The work sets that reach the phone: the days that end at the last work set of the exercise.
  recentWindowDays: 28,
  // Epley loses precision with many reps: a set further than this from failure gives no estimate.
  maxRepsToFailure: 12,
}

export type PrescriptionConfig = typeof PRESCRIPTION_CONFIG
