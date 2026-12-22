import { describe, expect, it } from 'vitest'
import { PRANCHA, SUPINO_RETO, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import {
  createWorkoutFlow,
  effortOf,
  lastSetPointsOf,
  shownValuesOf,
  type WorkoutFlowState,
  workoutFlowReducer,
} from './workout-flow'

const STARTED_AT = '2026-11-21T18:30:00.000Z'
const T0 = Date.UTC(2026, 10, 21, 18, 31, 5)

// Agachamento livre 4 x 4 at RPE 7 and 75% to 80% of an informed 1RM of 140 kg; the copy of the
// workout of the day carries a stale load, so the screen must compute the target load itself.
const SQUAT: TodayExercise = {
  plannedExerciseId: 'planned-squat',
  exercise: {
    id: 'exercise-squat',
    slug: 'agachamento-livre',
    name: 'Agachamento livre',
    kind: 'reps',
  },
  sets: 4,
  targetReps: 4,
  targetSeconds: null,
  restSeconds: 180,
  plannedLoadG: 60000,
  loadG: 60000,
  loadSource: 'program',
  muscleGroups: [{ slug: 'quadriceps', name: 'quadríceps' }],
  records: [],
  targetRpeTenths: 70,
  oneRepMaxMinPermille: 750,
  oneRepMaxMaxPermille: 800,
  oneRepMaxInput: { informedG: 140000, workSets: [] },
}

function flowOf(exercises: TodayExercise[]): WorkoutFlowState {
  return createWorkoutFlow({
    workoutId: '0193a1b2-0000-7000-8000-000000000601',
    startedAt: STARTED_AT,
    programId: 'program-1',
    day: todayDay('A', null, exercises),
    windows: [],
    levels: [],
  })
}

function next(state: WorkoutFlowState, nowMs: number): WorkoutFlowState {
  return workoutFlowReducer(state, { type: 'next', nowMs })
}

describe('Given agachamento-livre with the range of 75% to 80% and an informed 1RM of 140 kg', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the load is the target load of 105 kg', () => {
      expect(shownValuesOf(flowOf([SQUAT, PRANCHA])).loadG).toBe(105000)
    })
  })

  describe('When the athlete records the first set at 107.5 kg and opens the second', () => {
    it('Then the load passes from the set before', () => {
      const adjusted = workoutFlowReducer(flowOf([SQUAT, PRANCHA]), {
        type: 'adjust',
        field: 'loadG',
        steps: 1,
      })
      const second = workoutFlowReducer(next(adjusted, T0), {
        type: 'restEnd',
        nowMs: T0 + 180_000,
      })

      expect(shownValuesOf(second).loadG).toBe(107500)
    })
  })

  describe('When the athlete records 4 reps at the target load of 105 kg', () => {
    it('Then the set yields the 10 points of a set at the plan', () => {
      expect(lastSetPointsOf(next(flowOf([SQUAT, PRANCHA]), T0))?.points).toBe(10)
    })
  })

  describe('When the screen reads the effort of the set', () => {
    it('Then it shows RPE 7 and the range on 140 kg', () => {
      expect(effortOf(flowOf([SQUAT, PRANCHA]))).toEqual({
        targetRpeTenths: 70,
        oneRepMax: { minPermille: 750, maxPermille: 800, oneRepMaxG: 140000 },
        estimatedOneRepMaxG: null,
      })
    })
  })
})

describe('Given agachamento-livre with an informed 1RM of 120 kg and work sets that estimate 140 kg', () => {
  // A single rep at RPE 10 estimates the load itself; the set of 30 days ago is out of the window.
  const estimated: TodayExercise = {
    ...SQUAT,
    oneRepMaxInput: {
      informedG: 120000,
      workSets: [
        { performedAt: '2026-10-22T18:30:00.000Z', loadG: 200000, reps: 1, rpeTenths: 100 },
        { performedAt: '2026-11-18T18:30:00.000Z', loadG: 140000, reps: 1, rpeTenths: 100 },
        { performedAt: '2026-11-18T18:35:00.000Z', loadG: 140000, reps: 1, rpeTenths: 100 },
      ],
    },
  }

  describe('When the athlete opens the first set with no signal', () => {
    it('Then the load is the target load of 105 kg by the estimate', () => {
      expect(shownValuesOf(flowOf([estimated])).loadG).toBe(105000)
    })
  })

  describe('When the screen reads the effort of the set', () => {
    it('Then it shows the range on the estimate of 140 kg and the estimate itself', () => {
      expect(effortOf(flowOf([estimated]))).toEqual({
        targetRpeTenths: 70,
        oneRepMax: { minPermille: 750, maxPermille: 800, oneRepMaxG: 140000 },
        estimatedOneRepMaxG: 140000,
      })
    })
  })
})

describe('Given agachamento-livre with the range and no 1RM', () => {
  const noOneRepMax: TodayExercise = {
    ...SQUAT,
    loadG: 62500,
    loadSource: 'last_workout',
    oneRepMaxInput: { informedG: null, workSets: [] },
  }

  describe('When the athlete opens the first set', () => {
    it('Then the load comes from the workout of the day, as with no range', () => {
      expect(shownValuesOf(flowOf([noOneRepMax])).loadG).toBe(62500)
    })
  })

  describe('When the screen reads the effort of the set', () => {
    it('Then it shows RPE 7 and no range', () => {
      expect(effortOf(flowOf([noOneRepMax]))).toEqual({
        targetRpeTenths: 70,
        oneRepMax: null,
        estimatedOneRepMaxG: null,
      })
    })
  })
})

describe('Given supino-reto from a copy of the workout of the day saved before the prescription', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the load and the effort stay as before', () => {
      const state = flowOf([SUPINO_RETO])

      expect({ loadG: shownValuesOf(state).loadG, effort: effortOf(state) }).toEqual({
        loadG: 42500,
        effort: { targetRpeTenths: null, oneRepMax: null, estimatedOneRepMaxG: null },
      })
    })
  })
})
