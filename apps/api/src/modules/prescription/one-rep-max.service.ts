import { availableOneRepMaxOf, type OneRepMaxInput, PRESCRIPTION_CONFIG } from '@heavy-duty/game'
import type { Database } from '../../db/connection.js'
import { DomainError } from '../../errors/domain-error.js'
import {
  findActiveExerciseForPrescription,
  findInformedOneRepMax,
  listRecentWorkSets,
  upsertInformedOneRepMax,
} from './informed-one-rep-max.repository.js'
import type { OneRepMax, SetOneRepMaxInput } from './prescription.schemas.js'

// The inputs of the one rep max of an exercise, as the phone freezes them at the start (ADR-043).
export function oneRepMaxInputOf(db: Database, exerciseId: string): OneRepMaxInput {
  return {
    informedG: findInformedOneRepMax(db, exerciseId)?.oneRepMaxG ?? null,
    workSets: listRecentWorkSets(db, exerciseId, PRESCRIPTION_CONFIG.recentWindowDays),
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
    return {
      exerciseSlug: exercise.slug,
      oneRepMaxG: availableOneRepMaxOf(oneRepMaxInput, now.getTime()),
      source: oneRepMaxInput.workSets.length > 0 ? 'sets' : 'informed',
      informedOneRepMaxG: oneRepMaxG,
      informedAt,
    }
  })
}
