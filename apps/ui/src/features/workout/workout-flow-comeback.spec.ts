import { describe, expect, it } from 'vitest'
import { CRUCIFIXO, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import {
  createWorkoutFlow,
  effortOf,
  isComebackSet,
  lastSetPointsOf,
  shownValuesOf,
  type WorkoutFlowState,
  workoutFlowReducer,
} from './workout-flow'

const STARTED_AT = '2026-11-21T18:30:00.000Z'
const T0 = Date.UTC(2026, 10, 21, 18, 31, 5)
const TWENTY_DAYS_BEFORE = '2026-11-01T18:30:00.000Z'
const FIVE_DAYS_BEFORE = '2026-11-16T18:30:00.000Z'

// Agachamento livre 4 x 4 at RPE 7 and 75% to 80%; a single rep at RPE 10 estimates 140 kg, and
// the copy of the workout of the day carries a stale load the screen must not use.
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
  oneRepMaxInput: {
    informedG: null,
    workSets: [{ performedAt: TWENTY_DAYS_BEFORE, loadG: 140000, reps: 1, rpeTenths: 100 }],
  },
}

// Crucifixo with no range, last done at 14 kg; the copy of the workout of the day still has 14 kg.
const FLY: TodayExercise = {
  ...CRUCIFIXO,
  oneRepMaxInput: {
    informedG: null,
    workSets: [{ performedAt: TWENTY_DAYS_BEFORE, loadG: 14000, reps: 12, rpeTenths: 80 }],
  },
}

function flowOf(exercises: TodayExercise[]): WorkoutFlowState {
  return createWorkoutFlow({
    workoutId: '0193a1b2-0000-7000-8000-000000000701',
    startedAt: STARTED_AT,
    programId: 'program-1',
    day: todayDay('A', null, exercises),
    windows: [],
    levels: [],
  })
}

function adjust(
  state: WorkoutFlowState,
  field: 'loadG' | 'rpeTenths',
  steps: number,
): WorkoutFlowState {
  return workoutFlowReducer(state, { type: 'adjust', field, steps })
}

// Records the set on screen and ends the rest, so the next set of the exercise is on screen.
function recordAndRest(state: WorkoutFlowState, nowMs: number): WorkoutFlowState {
  const rest = workoutFlowReducer(state, { type: 'next', nowMs })
  return workoutFlowReducer(rest, { type: 'restEnd', nowMs: nowMs + 180_000 })
}

describe('Given agachamento-livre with the range and its last set 20 days before the start', () => {
  describe('When the athlete opens the first set with no signal', () => {
    it('Then the load is 95 kg, the range on 90% of the 1RM of 140 kg', () => {
      expect(shownValuesOf(flowOf([SQUAT])).loadG).toBe(95000)
    })

    it('Then the set shows the comeback', () => {
      expect(isComebackSet(flowOf([SQUAT]))).toBe(true)
    })

    it('Then the range sits on 126 kg, the 1RM of the target load, beside the estimate of 140 kg', () => {
      expect(effortOf(flowOf([SQUAT]))).toEqual({
        targetRpeTenths: 70,
        oneRepMax: { minPermille: 750, maxPermille: 800, oneRepMaxG: 126000 },
        estimatedOneRepMaxG: 140000,
      })
    })
  })

  describe('When the athlete records 95 kg x 4 at RPE 9 and opens the second set', () => {
    const second = recordAndRest(adjust(flowOf([SQUAT]), 'rpeTenths', 4), T0)

    it('Then the load is 85 kg by the 1RM of the set, not the 95 kg of the set before', () => {
      expect(shownValuesOf(second).loadG).toBe(85000)
    })

    it('Then 80 kg x 4 at RPE 10 falls short of the plan of 85 kg, not of one set by itself', () => {
      const lowered = adjust(adjust(second, 'loadG', -2), 'rpeTenths', 6)
      const recorded = workoutFlowReducer(lowered, { type: 'next', nowMs: T0 + 400_000 })

      expect(lastSetPointsOf(recorded)?.points).toBe(9)
    })

    it('Then the second set still shows the comeback', () => {
      expect(isComebackSet(second)).toBe(true)
    })
  })
})

describe('Given agachamento-livre with the range and its last set 5 days before the start', () => {
  const recent: TodayExercise = {
    ...SQUAT,
    oneRepMaxInput: {
      informedG: null,
      workSets: [{ performedAt: FIVE_DAYS_BEFORE, loadG: 140000, reps: 1, rpeTenths: 100 }],
    },
  }

  describe('When the athlete opens the first set', () => {
    it('Then the load is the target load of 105 kg, with no cut', () => {
      expect(shownValuesOf(flowOf([recent])).loadG).toBe(105000)
    })

    it('Then the set shows no comeback', () => {
      expect(isComebackSet(flowOf([recent]))).toBe(false)
    })
  })
})

describe('Given crucifixo with no range and its last set at 14 kg 20 days before the start', () => {
  describe('When the athlete opens the first set with no signal', () => {
    it('Then the load is 12.5 kg, 90% of 14 kg down to the step', () => {
      expect(shownValuesOf(flowOf([FLY])).loadG).toBe(12500)
    })

    it('Then the set shows the comeback', () => {
      expect(isComebackSet(flowOf([FLY]))).toBe(true)
    })
  })

  describe('When the athlete records the first set at 15 kg and opens the second', () => {
    it('Then the load passes from the set before', () => {
      const second = recordAndRest(adjust(flowOf([FLY]), 'loadG', 1), T0)

      expect(shownValuesOf(second).loadG).toBe(15000)
    })
  })
})

describe('Given crucifixo read by the API in a comeback, at 12.5 kg, and a start 5 days after its last set', () => {
  const readInComeback: TodayExercise = {
    ...CRUCIFIXO,
    loadG: 12500,
    loadSource: 'last_workout',
    comeback: true,
    oneRepMaxInput: {
      informedG: null,
      workSets: [{ performedAt: FIVE_DAYS_BEFORE, loadG: 14000, reps: 12, rpeTenths: 80 }],
    },
  }

  describe('When the athlete opens the first set', () => {
    it('Then the load is the 14 kg of the last set, with no cut', () => {
      expect(shownValuesOf(flowOf([readInComeback])).loadG).toBe(14000)
    })
  })
})

describe('Given crucifixo from a copy of the workout of the day saved before the prescription', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the load stays the one of the copy, with no comeback', () => {
      const state = flowOf([CRUCIFIXO])

      expect({ loadG: shownValuesOf(state).loadG, comeback: isComebackSet(state) }).toEqual({
        loadG: 14000,
        comeback: false,
      })
    })
  })
})
