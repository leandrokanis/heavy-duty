import type { Database } from '../../db/connection.js'
import { DomainError } from '../../errors/domain-error.js'
import {
  existsWarmupSet,
  existsWorkSetOfExercise,
  findWarmupSetRow,
  insertWarmupSet,
} from './workout.repository.js'
import {
  ensureWorkout,
  matchWorkout,
  parseLetter,
  requireItemPlan,
  toUtcIso,
} from './workout-start.service.js'
import type { RecordWarmupSetBody, WarmupSet } from './workouts.schemas.js'

export type RecordedWarmupSet = { warmup: WarmupSet; created: boolean }

// The same order as the record of a set (decision 30); the warm-up set stays apart from the work
// sets, so no rule of the game reads it (ADR-044).
export function recordWarmupSet(
  db: Database,
  workoutId: string,
  input: RecordWarmupSetBody,
): RecordedWarmupSet {
  return db.transaction(() => {
    const start = matchWorkout(db, workoutId, input.workout)
    const stored = findWarmupSetRow(db, input.id)
    if (stored) {
      if (!isSameWarmup(stored, workoutId, input)) {
        throw new DomainError(
          'warmup_set_id_conflict',
          'aquecimento já registrado com outros valores',
          'conflict',
        )
      }
      return { warmup: stored, created: false }
    }
    parseLetter(input.workout.letter)
    parseWarmupValues(input)
    const { programDayId, planned } = requireItemPlan(
      db,
      start,
      input.plannedExerciseId,
      input.exerciseId,
    )
    if (planned.kind !== 'reps') {
      throw new DomainError(
        'warmup_set_kind_invalid',
        'aquecimento só em exercício de repetições',
        'invalid',
      )
    }
    ensureWorkout(db, start, programDayId)
    if (existsWorkSetOfExercise(db, workoutId, input.exerciseId)) {
      throw new DomainError(
        'warmup_after_work_set',
        'o aquecimento vem antes da primeira série de trabalho do exercício',
        'conflict',
      )
    }
    if (existsWarmupSet(db, workoutId, input.exerciseId, input.warmupNumber)) {
      throw new DomainError(
        'warmup_set_duplicated',
        'aquecimento já registrado neste treino',
        'conflict',
      )
    }
    const warmup: WarmupSet = {
      id: input.id,
      workoutId,
      exerciseId: input.exerciseId,
      plannedExerciseId: input.plannedExerciseId,
      warmupNumber: input.warmupNumber,
      loadG: input.loadG,
      reps: input.reps,
      performedAt: toUtcIso(input.performedAt),
    }
    insertWarmupSet(db, warmup)
    return { warmup, created: true }
  })
}

// performedAt and plannedExerciseId stay out, as in the set (decision 29).
function isSameWarmup(stored: WarmupSet, workoutId: string, input: RecordWarmupSetBody): boolean {
  return (
    stored.workoutId === workoutId &&
    stored.exerciseId === input.exerciseId &&
    stored.warmupNumber === input.warmupNumber &&
    stored.loadG === input.loadG &&
    stored.reps === input.reps
  )
}

function parseWarmupValues(input: RecordWarmupSetBody): void {
  if (input.loadG < 0) {
    throw new DomainError('warmup_set_load_invalid', 'carga inválida', 'invalid')
  }
  if (input.reps < 1) {
    throw new DomainError('warmup_set_reps_invalid', 'repetições inválidas', 'invalid')
  }
  if (input.warmupNumber < 1) {
    throw new DomainError('warmup_set_number_invalid', 'número do aquecimento inválido', 'invalid')
  }
}
