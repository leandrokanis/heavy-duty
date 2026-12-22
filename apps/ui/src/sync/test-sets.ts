import { SUPINO_RETO } from '@/features/workout/test-today'
import type { RecordWorkoutSetBody } from '@/features/workout/workout-set.types'
import type { RecordWarmupSetBody } from '@/features/workout/workout-warmup.types'

// A set of supino-reto with the values of the fixtures; override what the case needs.
export function pendingSetBody(
  overrides: Partial<RecordWorkoutSetBody> = {},
): RecordWorkoutSetBody {
  return {
    id: '0193a1b2-0000-7000-8000-000000000501',
    workout: { programId: 'program-1', letter: 'A', startedAt: '2026-11-21T18:30:00.000Z' },
    plannedExerciseId: SUPINO_RETO.plannedExerciseId,
    exerciseId: SUPINO_RETO.exercise.id,
    setNumber: 1,
    loadG: SUPINO_RETO.loadG,
    reps: SUPINO_RETO.targetReps as number,
    performedAt: '2026-11-21T18:31:05.000Z',
    ...overrides,
  }
}

// Warm-up 1 of supino-reto at 20 kg for 10 reps; override what the case needs.
export function pendingWarmupBody(
  overrides: Partial<RecordWarmupSetBody> = {},
): RecordWarmupSetBody {
  return {
    id: '0193a1b2-0000-7000-8000-000000000701',
    workout: { programId: 'program-1', letter: 'A', startedAt: '2026-11-21T18:30:00.000Z' },
    plannedExerciseId: SUPINO_RETO.plannedExerciseId,
    exerciseId: SUPINO_RETO.exercise.id,
    warmupNumber: 1,
    loadG: 20000,
    reps: 10,
    performedAt: '2026-11-21T18:30:30.000Z',
    ...overrides,
  }
}
