import { describe, expect, it } from 'vitest'
import { doneExercisesOf } from './done-exercises'
import { PRANCHA, SUPINO_RETO, TRICEPS_POLIA } from './test-today'
import type { RecordWorkoutSetBody } from './workout-set.types'

const WORKOUT = { programId: 'program-1', letter: 'A', startedAt: '2026-11-21T18:30:00.000Z' }

function setOf(
  planned: typeof SUPINO_RETO,
  setNumber: number,
  measure: { loadG: number; reps?: number; seconds?: number },
): RecordWorkoutSetBody {
  return {
    id: `${planned.plannedExerciseId}-${setNumber}`,
    workout: WORKOUT,
    plannedExerciseId: planned.plannedExerciseId,
    exerciseId: planned.exercise.id,
    setNumber,
    performedAt: `2026-11-21T18:3${setNumber}:00.000Z`,
    ...measure,
  }
}

describe('Given 3 sets of supino at 40 kg × 10 and 2 sets of prancha of 45 s and 30 s', () => {
  describe('When the done exercises are read', () => {
    it('Then supino should total 1.200 kg in volume and prancha 75 s, with no volume (D46)', () => {
      const recorded = [
        setOf(SUPINO_RETO, 1, { loadG: 40_000, reps: 10 }),
        setOf(SUPINO_RETO, 2, { loadG: 40_000, reps: 10 }),
        setOf(SUPINO_RETO, 3, { loadG: 40_000, reps: 10 }),
        setOf(PRANCHA, 1, { loadG: 0, seconds: 45 }),
        setOf(PRANCHA, 2, { loadG: 0, seconds: 30 }),
      ]

      const done = doneExercisesOf([SUPINO_RETO, PRANCHA, TRICEPS_POLIA], recorded)

      expect(
        done.map(({ name, kind, sets, volumeG, seconds }) => ({
          name,
          kind,
          sets: sets.length,
          volumeG,
          seconds,
        })),
      ).toEqual([
        { name: 'Supino reto', kind: 'reps', sets: 3, volumeG: 1_200_000, seconds: 0 },
        { name: 'Prancha', kind: 'time', sets: 2, volumeG: 0, seconds: 75 },
      ])
    })
  })
})

describe('Given prancha done before supino, out of the program order', () => {
  describe('When the done exercises are read', () => {
    it('Then they should follow the program order, with the sets in the order recorded', () => {
      const recorded = [
        setOf(PRANCHA, 1, { loadG: 0, seconds: 45 }),
        setOf(SUPINO_RETO, 1, { loadG: 40_000, reps: 10 }),
        setOf(SUPINO_RETO, 2, { loadG: 42_500, reps: 8 }),
      ]

      const done = doneExercisesOf([SUPINO_RETO, PRANCHA], recorded)

      expect(done.map(({ name, sets }) => [name, sets.map(({ setNumber }) => setNumber)])).toEqual([
        ['Supino reto', [1, 2]],
        ['Prancha', [1]],
      ])
    })
  })
})

describe('Given supino with the record for 10 reps at 42.5 kg (US-F18-01)', () => {
  describe('When set 2 lifts 45 kg for 10 reps', () => {
    it('Then only set 2 should be marked as a record', () => {
      const supino = { ...SUPINO_RETO, records: [{ reps: 10, loadG: 42_500 }] }
      const recorded = [
        setOf(supino, 1, { loadG: 42_500, reps: 10 }),
        setOf(supino, 2, { loadG: 45_000, reps: 10 }),
      ]

      const [done] = doneExercisesOf([supino], recorded)

      expect(done?.sets.map(({ record }) => record)).toEqual([false, true])
    })
  })
})
