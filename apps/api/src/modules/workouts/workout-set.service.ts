import type { Database } from '../../db/connection.js'
import { DomainError } from '../../errors/domain-error.js'
import type { ExerciseKind } from '../catalog/catalog.schemas.js'
import { plannedLoadAtRecord } from '../prescription/target-load.service.js'
import {
  countPlannedGroupSets,
  existsWorkoutSet,
  findWorkoutSetRow,
  insertWorkoutSet,
} from './workout.repository.js'
import {
  ensureWorkout,
  matchWorkout,
  parseLetter,
  requireItemPlan,
  toUtcIso,
} from './workout-start.service.js'
import type { RecordWorkoutSetBody, WorkoutSet } from './workouts.schemas.js'

export type RecordedWorkoutSet = { set: WorkoutSet; created: boolean }

// The order follows decision 30: a replay answers before the plan is read, and
// every refusal happens before the first write of the transaction.
export function recordWorkoutSet(
  db: Database,
  workoutId: string,
  input: RecordWorkoutSetBody,
): RecordedWorkoutSet {
  return db.transaction(() => {
    const start = matchWorkout(db, workoutId, input.workout)
    const stored = findWorkoutSetRow(db, input.id)
    if (stored) {
      if (!isSameSet(stored, workoutId, input)) {
        throw new DomainError(
          'workout_set_id_conflict',
          'série já registrada com outros valores',
          'conflict',
        )
      }
      return { set: stored, created: false }
    }
    parseLetter(input.workout.letter)
    parseValues(input)
    parseRpe(input.rpeTenths)
    const { programDayId, planned } = requireItemPlan(
      db,
      start,
      input.plannedExerciseId,
      input.exerciseId,
    )
    parseMeasureOfKind(planned.kind, input)
    ensureWorkout(db, start, programDayId)
    if (existsWorkoutSet(db, workoutId, input.exerciseId, input.setNumber)) {
      throw new DomainError(
        'workout_set_duplicated',
        'série já registrada neste treino',
        'conflict',
      )
    }
    const set: WorkoutSet = {
      id: input.id,
      workoutId,
      exerciseId: input.exerciseId,
      plannedExerciseId: input.plannedExerciseId,
      setNumber: input.setNumber,
      loadG: input.loadG,
      reps: input.reps ?? null,
      seconds: input.seconds ?? null,
      performedAt: toUtcIso(input.performedAt),
      rpeTenths: input.rpeTenths ?? null,
    }
    const startedAt = start.existing?.startedAt ?? start.workout.startedAt
    insertWorkoutSet(db, set, {
      plannedLoadG: plannedLoadAtRecord(db, planned, startedAt, set),
      targetReps: planned.targetReps,
      targetSeconds: planned.targetSeconds,
      targetRpeTenths: planned.targetRpeTenths,
      plannedGroupSets: countPlannedGroupSets(db, programDayId, input.exerciseId),
    })
    return { set, created: true }
  })
}

// performedAt and plannedExerciseId stay out: the link turns null when the plan changes (decision 29).
function isSameSet(stored: WorkoutSet, workoutId: string, input: RecordWorkoutSetBody): boolean {
  return (
    stored.workoutId === workoutId &&
    stored.exerciseId === input.exerciseId &&
    stored.setNumber === input.setNumber &&
    stored.loadG === input.loadG &&
    stored.reps === (input.reps ?? null) &&
    stored.seconds === (input.seconds ?? null) &&
    stored.rpeTenths === (input.rpeTenths ?? null)
  )
}

const MEASURE_INVALID: [code: string, message: string] = [
  'workout_set_measure_invalid',
  'informe repetições no exercício de repetição e segundos no exercício de tempo',
]

export type MeasuredValues = { loadG: number; reps?: number; seconds?: number }

// Shared by the record and the correction, so both refuse a value with the same code.
export function parseMeasuredValues(values: MeasuredValues): void {
  if (values.loadG < 0) {
    throw new DomainError('workout_set_load_invalid', 'carga inválida', 'invalid')
  }
  if ((values.reps === undefined) === (values.seconds === undefined)) {
    throw new DomainError(...MEASURE_INVALID, 'invalid')
  }
  if (values.reps !== undefined && values.reps < 1) {
    throw new DomainError('workout_set_reps_invalid', 'repetições inválidas', 'invalid')
  }
  if (values.seconds !== undefined && values.seconds < 1) {
    throw new DomainError('workout_set_seconds_invalid', 'tempo inválido', 'invalid')
  }
}

// Shared by the record, the correction and the MCP edit (DC-01): tenths from 10 to 100, by halves.
export function parseRpe(rpeTenths: number | null | undefined): void {
  if (rpeTenths === undefined || rpeTenths === null) return
  if (rpeTenths < 10 || rpeTenths > 100 || rpeTenths % 5 !== 0) {
    throw new DomainError(
      'workout_set_rpe_invalid',
      'RPE inválido: informe de 10 a 100, em décimos de meio em meio ponto (95 para RPE 9,5)',
      'invalid',
    )
  }
}

export function parseMeasureOfKind(kind: ExerciseKind, values: MeasuredValues): void {
  const measure = kind === 'reps' ? values.reps : values.seconds
  if (measure === undefined) {
    throw new DomainError(...MEASURE_INVALID, 'invalid')
  }
}

function parseValues(input: RecordWorkoutSetBody): void {
  parseMeasuredValues(input)
  if (input.setNumber < 1) {
    throw new DomainError('workout_set_number_invalid', 'número da série inválido', 'invalid')
  }
}
