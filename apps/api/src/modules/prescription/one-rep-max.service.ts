import { type OneRepMaxInput, oneRepMaxOf, PRESCRIPTION_CONFIG } from '@heavy-duty/game'
import type { Database } from '../../db/connection.js'
import { DomainError } from '../../errors/domain-error.js'
import {
  findActiveExerciseForPrescription,
  findInformedOneRepMax,
  listActiveRepsExercises,
  upsertInformedOneRepMax,
} from './informed-one-rep-max.repository.js'
import type {
  ExerciseOneRepMax,
  ListOneRepMaxesInput,
  OneRepMax,
  OneRepMaxList,
  SetOneRepMaxInput,
} from './prescription.schemas.js'
import { listRecentWorkSets } from './work-set.repository.js'

// The inputs of the one rep max of an exercise, as the phone freezes them at the start (ADR-043);
// with before, the start of a workout, the sets of that workout stay out.
export function oneRepMaxInputOf(
  db: Database,
  exerciseId: string,
  before?: string,
): OneRepMaxInput {
  return {
    informedG: findInformedOneRepMax(db, exerciseId)?.oneRepMaxG ?? null,
    workSets: listRecentWorkSets(db, exerciseId, PRESCRIPTION_CONFIG.recentWindowDays, before),
  }
}

// Applies at once with no preview: a new value replaces the old and no history changes (ADR-026).
export function setOneRepMax(db: Database, input: SetOneRepMaxInput, now: Date): OneRepMax {
  return db.transaction(() => {
    const { oneRepMaxG } = input
    if (oneRepMaxG === undefined || !Number.isSafeInteger(oneRepMaxG) || oneRepMaxG <= 0) {
      throw new DomainError(
        'one_rep_max_invalid',
        'informe o 1RM em gramas, inteiro maior que zero (140 kg = 140000)',
        'invalid',
      )
    }
    const exercise = findActiveExerciseForPrescription(db, input.exerciseSlug ?? '')
    if (!exercise) {
      throw new DomainError('exercise_not_found', 'exercício não encontrado', 'not_found_reference')
    }
    if (exercise.kind !== 'reps') {
      throw new DomainError(
        'one_rep_max_reps_only',
        'o 1RM só vale para exercício de repetições',
        'invalid',
      )
    }
    const informedAt = now.toISOString()
    upsertInformedOneRepMax(db, { exerciseId: exercise.id, oneRepMaxG, informedAt })
    const oneRepMaxInput = oneRepMaxInputOf(db, exercise.id)
    const current = oneRepMaxOf(oneRepMaxInput, now.getTime(), PRESCRIPTION_CONFIG)
    return {
      exerciseSlug: exercise.slug,
      oneRepMaxG: current?.oneRepMaxG ?? null,
      source: current?.source ?? (oneRepMaxInput.workSets.length > 0 ? 'sets' : 'informed'),
      informedOneRepMaxG: oneRepMaxG,
      informedAt,
    }
  })
}

// The one rep max in use now of each active reps exercise that has one, by name (ADR-043).
export function listOneRepMaxes(
  db: Database,
  input: ListOneRepMaxesInput,
  now: Date,
): OneRepMaxList {
  const exerciseRows = listActiveRepsExercises(db, input.exerciseSlug)
  if (input.exerciseSlug !== undefined && exerciseRows.length === 0) {
    throw new DomainError('exercise_not_found', 'exercício não encontrado', 'not_found_reference')
  }
  const oneRepMaxes = exerciseRows.flatMap((exercise): ExerciseOneRepMax[] => {
    const oneRepMaxInput = oneRepMaxInputOf(db, exercise.id)
    const current = oneRepMaxOf(oneRepMaxInput, now.getTime(), PRESCRIPTION_CONFIG)
    if (current === null) return []
    const pastSets = oneRepMaxInput.workSets.filter(
      (set) => Date.parse(set.performedAt) < now.getTime(),
    )
    return [
      {
        exerciseSlug: exercise.slug,
        exerciseName: exercise.name,
        ...current,
        lastSetAt: pastSets.at(-1)?.performedAt ?? null,
        informedOneRepMaxG: oneRepMaxInput.informedG,
      },
    ]
  })
  return { oneRepMaxes }
}
