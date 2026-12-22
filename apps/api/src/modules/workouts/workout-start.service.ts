import type { Database } from '../../db/connection.js'
import { DomainError } from '../../errors/domain-error.js'
import { findProgramDayRow, findProgramRow } from '../programs/program.repository.js'
import {
  findPlannedExerciseTarget,
  findWorkoutRow,
  insertWorkout,
  type PlannedExerciseTarget,
  type WorkoutRow,
} from './workout.repository.js'

// The workout block of a set or a warm-up set, as the app sends it.
export type WorkoutInput = { programId: string; letter: string; startedAt: string }

type WorkoutData = Pick<WorkoutRow, 'programId' | 'letter' | 'startedAt'>

// The workout an item belongs to: the data it carries and the stored row, if any.
export type WorkoutStart = {
  workoutId: string
  workout: WorkoutData
  existing: WorkoutRow | undefined
}

export type ItemPlan = { programDayId: string; planned: PlannedExerciseTarget }

// A workout id stored with other data is refused before the replay of the item answers.
export function matchWorkout(db: Database, workoutId: string, input: WorkoutInput): WorkoutStart {
  const workout: WorkoutData = {
    programId: input.programId,
    letter: input.letter.toUpperCase(),
    startedAt: toUtcIso(input.startedAt),
  }
  const existing = findWorkoutRow(db, workoutId)
  if (existing && !isSameWorkout(existing, workout)) {
    throw new DomainError('workout_conflict', 'treino já registrado com outros dados', 'conflict')
  }
  return { workoutId, workout, existing }
}

function isSameWorkout(stored: WorkoutRow, workout: WorkoutData): boolean {
  return (
    stored.programId === workout.programId &&
    stored.letter === workout.letter &&
    stored.startedAt === workout.startedAt
  )
}

// Checked before upper-casing: 'ı'.toUpperCase() is 'I', so a later check would accept it.
const ASCII_LETTER = /^[A-Za-z]$/

export function parseLetter(letter: string): void {
  if (!ASCII_LETTER.test(letter)) {
    throw new DomainError('program_day_letter_invalid', 'a letra deve ser de A a Z', 'invalid')
  }
}

// Program, letter and planned exercise come in the body, so a missing one is a missing reference (422).
export function requireItemPlan(
  db: Database,
  start: WorkoutStart,
  plannedExerciseId: string,
  exerciseId: string,
): ItemPlan {
  const { workout } = start
  if (!findProgramRow(db, workout.programId)) {
    throw new DomainError('program_not_found', 'programa não encontrado', 'not_found_reference')
  }
  const day = findProgramDayRow(db, workout.programId, workout.letter)
  if (!day) {
    throw new DomainError(
      'program_day_not_found',
      'letra não encontrada no programa',
      'not_found_reference',
    )
  }
  const planned = findPlannedExerciseTarget(db, plannedExerciseId)
  if (!planned || planned.programDayId !== day.id) {
    throw new DomainError(
      'planned_exercise_not_found',
      'exercício não encontrado na letra',
      'not_found_reference',
    )
  }
  if (planned.exerciseId !== exerciseId) {
    throw new DomainError(
      'workout_set_exercise_mismatch',
      'exercício diferente do exercício do programa',
      'invalid',
    )
  }
  return { programDayId: day.id, planned }
}

// The first item of a workout, a set or a warm-up set, creates it.
export function ensureWorkout(db: Database, start: WorkoutStart, programDayId: string): void {
  if (!start.existing) {
    insertWorkout(db, { id: start.workoutId, programDayId, ...start.workout })
  }
}

// The schema already accepts only UTC ISO 8601; this unifies the precision.
export function toUtcIso(value: string): string {
  return new Date(value).toISOString()
}
