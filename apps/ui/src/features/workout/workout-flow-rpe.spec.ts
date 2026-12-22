import { describe, expect, it } from 'vitest'
import { PRANCHA, SUPINO_RETO, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import {
  createWorkoutFlow,
  lastSetPointsOf,
  restoreWorkoutFlow,
  shownValuesOf,
  type WorkoutFlowState,
  workoutFlowReducer,
  workoutPointsOf,
} from './workout-flow'

const T0 = Date.UTC(2026, 10, 21, 18, 31, 5)

const SUPINO_AT_RPE_8: TodayExercise = { ...SUPINO_RETO, targetRpeTenths: 80 }

function flowOf(exercises: TodayExercise[]): WorkoutFlowState {
  return createWorkoutFlow({
    workoutId: '0193a1b2-0000-7000-8000-000000000601',
    startedAt: '2026-11-21T18:30:00.000Z',
    programId: 'program-1',
    day: todayDay('A', null, exercises),
    windows: [],
    levels: [],
  })
}

function adjustRpe(state: WorkoutFlowState, steps: number): WorkoutFlowState {
  return workoutFlowReducer(state, { type: 'adjust', field: 'rpeTenths', steps })
}

function next(state: WorkoutFlowState, nowMs: number): WorkoutFlowState {
  return workoutFlowReducer(state, { type: 'next', nowMs })
}

function secondSetOf(state: WorkoutFlowState): WorkoutFlowState {
  return workoutFlowReducer(next(state, T0), { type: 'restEnd', nowMs: T0 + 90_000 })
}

describe('Given supino-reto with the target RPE 8', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the RPE starts at the target RPE 8', () => {
      expect(shownValuesOf(flowOf([SUPINO_AT_RPE_8])).rpeTenths).toBe(80)
    })
  })

  describe('When the athlete records the set with no adjust', () => {
    it('Then the set goes with RPE 8 in one tap', () => {
      const recorded = next(flowOf([SUPINO_AT_RPE_8]), T0)

      expect(recorded.recorded.map(({ rpeTenths }) => rpeTenths)).toEqual([80])
    })
  })

  describe('When the athlete drags the RPE three steps up and records', () => {
    it('Then the set goes with RPE 9.5', () => {
      const recorded = next(adjustRpe(flowOf([SUPINO_AT_RPE_8]), 3), T0)

      expect(recorded.recorded.map(({ rpeTenths }) => rpeTenths)).toEqual([95])
    })
  })

  describe('When the athlete records the first set at RPE 9.5 and opens the second', () => {
    it('Then the second set starts again at the target RPE 8', () => {
      const second = secondSetOf(adjustRpe(flowOf([SUPINO_AT_RPE_8]), 3))

      expect(shownValuesOf(second).rpeTenths).toBe(80)
    })
  })

  describe('When the athlete drags the RPE past 10', () => {
    it('Then the RPE stops at 10', () => {
      expect(shownValuesOf(adjustRpe(flowOf([SUPINO_AT_RPE_8]), 9)).rpeTenths).toBe(100)
    })
  })
})

describe('Given supino-reto with no target RPE', () => {
  describe('When the athlete opens the set', () => {
    it('Then the RPE starts empty', () => {
      expect(shownValuesOf(flowOf([SUPINO_RETO])).rpeTenths).toBeNull()
    })
  })

  describe('When the athlete records the set with no adjust', () => {
    it('Then the set goes with no RPE', () => {
      const recorded = next(flowOf([SUPINO_RETO]), T0)

      expect(recorded.recorded[0]).not.toHaveProperty('rpeTenths')
    })
  })

  describe.each([
    ['up', 1],
    ['down', -1],
  ])('When the athlete drags the empty RPE one step %s', (_direction, steps) => {
    it('Then the RPE starts from 8', () => {
      expect(shownValuesOf(adjustRpe(flowOf([SUPINO_RETO]), steps)).rpeTenths).toBe(80)
    })
  })
})

describe('Given prancha with the target RPE 7', () => {
  describe('When the athlete sets RPE 8 before the time and the time ends', () => {
    it('Then the timed set goes with RPE 8', () => {
      const flow = adjustRpe(flowOf([{ ...PRANCHA, targetRpeTenths: 70 }]), 2)
      const counting = next(flow, T0)
      const ended = workoutFlowReducer(counting, { type: 'timerReach', nowMs: T0 + 3_000 })
      const recorded = workoutFlowReducer(ended, { type: 'timerReach', nowMs: T0 + 48_000 })

      expect(recorded.recorded.map(({ rpeTenths }) => rpeTenths)).toEqual([80])
    })
  })
})

describe('Given a workout saved before the RPE of the set, with an adjusted load', () => {
  describe('When the app restores it', () => {
    it('Then the adjusted load stays and the RPE is empty', () => {
      const saved = workoutFlowReducer(flowOf([SUPINO_RETO]), {
        type: 'adjust',
        field: 'loadG',
        steps: 1,
      })
      const { rpeTenths: _rpe, ...oldDraft } = saved.draft as NonNullable<typeof saved.draft>

      const restored = restoreWorkoutFlow(
        { ...saved, draft: oldDraft as NonNullable<typeof saved.draft> },
        T0,
      )

      expect(shownValuesOf(restored)).toMatchObject({ loadG: 45000, rpeTenths: null })
    })
  })
})

describe('Given the rest after set 1 of supino-reto recorded at RPE 8, with the correction open', () => {
  describe('When the athlete saves the correction with RPE 9', () => {
    it('Then the last set goes with RPE 9', () => {
      const resting = next(flowOf([SUPINO_AT_RPE_8]), T0)
      const open = workoutFlowReducer(resting, { type: 'openSheet', sheet: 'correction' })

      const corrected = workoutFlowReducer(open, {
        type: 'correctLastSet',
        values: { loadG: 42500, reps: 10, seconds: null, rpeTenths: 90 },
        nowMs: T0 + 5_000,
      })

      expect(corrected.recorded.map(({ rpeTenths }) => rpeTenths)).toEqual([90])
    })
  })
})

describe('Given set 1 of supino-reto at the plan of 40 kg x 10 and RPE 8, recorded at RPE 8', () => {
  const atPlan: TodayExercise = { ...SUPINO_AT_RPE_8, loadG: 40000 }

  describe('When the screen reads the provisional points', () => {
    it('Then the set yields the full 10 points', () => {
      const resting = next(flowOf([atPlan]), T0)

      expect({ set: lastSetPointsOf(resting)?.points, workout: workoutPointsOf(resting) }).toEqual({
        set: 10,
        workout: 10,
      })
    })
  })

  describe('When the athlete corrects the RPE of the last set to 5', () => {
    it('Then the provisional points of the set and of the workout fall to half', () => {
      const resting = next(flowOf([atPlan]), T0)
      const open = workoutFlowReducer(resting, { type: 'openSheet', sheet: 'correction' })

      const corrected = workoutFlowReducer(open, {
        type: 'correctLastSet',
        values: { loadG: 40000, reps: 10, seconds: null, rpeTenths: 50 },
        nowMs: T0 + 5_000,
      })

      expect({
        set: lastSetPointsOf(corrected)?.points,
        workout: workoutPointsOf(corrected),
      }).toEqual({ set: 5, workout: 5 })
    })
  })
})
