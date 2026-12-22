import { describe, expect, it } from 'vitest'
import { PRANCHA, SUPINO_RETO, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import { DOUBLE_TAP_GUARD_MS } from './workout.config'
import {
  createWorkoutFlow,
  restoreWorkoutFlow,
  sequenceOf,
  shownValuesOf,
  type WorkoutFlowState,
  warmupOf,
  workoutFlowReducer,
  workoutPointsOf,
} from './workout-flow'

const STARTED_AT = '2026-11-21T18:30:00.000Z'
const T0 = Date.UTC(2026, 10, 21, 18, 31, 5)
const STEP_MS = DOUBLE_TAP_GUARD_MS + 1

// Agachamento livre with 2 warm-up sets and 1 work set of 5 reps at 100 kg.
const SQUAT: TodayExercise = {
  plannedExerciseId: 'planned-squat',
  exercise: {
    id: 'exercise-squat',
    slug: 'agachamento-livre',
    name: 'Agachamento livre',
    kind: 'reps',
  },
  sets: 1,
  targetReps: 5,
  targetSeconds: null,
  restSeconds: 180,
  plannedLoadG: 100000,
  loadG: 100000,
  loadSource: 'program',
  muscleGroups: [{ slug: 'quadriceps', name: 'quadríceps' }],
  records: [],
  warmupSets: 2,
  lastWarmups: [],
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

// Taps "Próximo" n times, each one past the double-tap guard of the step before.
function tapNext(state: WorkoutFlowState, times: number, startMs = T0): WorkoutFlowState {
  let current = state
  for (let tap = 0; tap < times; tap += 1) {
    current = workoutFlowReducer(current, { type: 'next', nowMs: startMs + tap * STEP_MS })
  }
  return current
}

function screenOf(state: WorkoutFlowState) {
  return { phase: state.phase, warmup: warmupOf(state), setNumber: state.setNumber }
}

describe('Given agachamento-livre with 2 warm-up sets and 1 work set', () => {
  describe('When the athlete opens the exercise', () => {
    it('Then the screen shows warm-up 1 of 2', () => {
      expect(screenOf(flowOf([SQUAT, PRANCHA]))).toEqual({
        phase: 'set',
        warmup: { warmupNumber: 1, warmupSets: 2 },
        setNumber: 1,
      })
    })
  })

  describe('When the athlete taps "Próximo" on warm-up 1 of 2', () => {
    it('Then the screen shows warm-up 2 of 2, with no rest', () => {
      expect(screenOf(tapNext(flowOf([SQUAT, PRANCHA]), 1))).toEqual({
        phase: 'set',
        warmup: { warmupNumber: 2, warmupSets: 2 },
        setNumber: 1,
      })
    })
  })

  describe('When the athlete taps "Próximo" on warm-up 2 of 2', () => {
    it('Then the screen shows work set 1, with no rest', () => {
      expect(screenOf(tapNext(flowOf([SQUAT, PRANCHA]), 2))).toEqual({
        phase: 'set',
        warmup: null,
        setNumber: 1,
      })
    })
  })

  describe('When the athlete taps "Próximo" twice within the double-tap guard on warm-up 1', () => {
    it('Then only warm-up 1 is recorded', () => {
      const first = workoutFlowReducer(flowOf([SQUAT, PRANCHA]), { type: 'next', nowMs: T0 })
      const second = workoutFlowReducer(first, { type: 'next', nowMs: T0 + 100 })

      expect(second.recordedWarmups.map(({ warmupNumber }) => warmupNumber)).toEqual([1])
    })
  })

  describe('When the athlete records the 2 warm-up sets and the work set', () => {
    it('Then the warm-up sets go apart, with the load and reps shown, and only the work set counts', () => {
      const done = tapNext(flowOf([SQUAT, PRANCHA]), 3)

      expect({
        warmups: done.recordedWarmups.map(({ warmupNumber, loadG, reps }) => ({
          warmupNumber,
          loadG,
          reps,
        })),
        workSets: done.recorded.map(({ setNumber }) => setNumber),
        points: workoutPointsOf(done),
      }).toEqual({
        warmups: [
          { warmupNumber: 1, loadG: 0, reps: 5 },
          { warmupNumber: 2, loadG: 0, reps: 5 },
        ],
        workSets: [1],
        points: 10,
      })
    })
  })

  describe('When there is no warm-up of a last workout', () => {
    it('Then the warm-up starts at 0 kg and the reps of the target', () => {
      expect(shownValuesOf(flowOf([SQUAT, PRANCHA]))).toEqual({
        loadG: 0,
        reps: 5,
        seconds: null,
        rpeTenths: null,
      })
    })
  })

  describe('When the last workout did warm-up 2 at 60 kg for 3 reps', () => {
    it('Then warm-up 2 starts from 60 kg and 3 reps', () => {
      const squat = {
        ...SQUAT,
        lastWarmups: [
          { warmupNumber: 1, loadG: 40000, reps: 8 },
          { warmupNumber: 2, loadG: 60000, reps: 3 },
        ],
      }

      expect(shownValuesOf(tapNext(flowOf([squat, PRANCHA]), 1))).toEqual({
        loadG: 60000,
        reps: 3,
        seconds: null,
        rpeTenths: null,
      })
    })
  })

  describe('When the athlete records warm-up 1 adjusted to 20 kg', () => {
    it('Then work set 1 still starts from the load of the program', () => {
      const adjusted = workoutFlowReducer(flowOf([SQUAT, PRANCHA]), {
        type: 'adjust',
        field: 'loadG',
        steps: 8,
      })

      expect(shownValuesOf(tapNext(adjusted, 2)).loadG).toBe(100000)
    })
  })

  describe('When the athlete goes to prancha in the middle of the warm-up and back', () => {
    it('Then the warm-up goes on from warm-up 2', () => {
      const atPrancha = workoutFlowReducer(tapNext(flowOf([SQUAT, PRANCHA]), 1), {
        type: 'goTo',
        exerciseIndex: 1,
        nowMs: T0 + 5 * STEP_MS,
      })
      const back = workoutFlowReducer(atPrancha, {
        type: 'goTo',
        exerciseIndex: 0,
        nowMs: T0 + 10 * STEP_MS,
      })

      expect(warmupOf(back)).toEqual({ warmupNumber: 2, warmupSets: 2 })
    })
  })

  describe('When the athlete reads the sequence of the workout', () => {
    it('Then agachamento-livre counts only its work set and shows its 2 warm-up sets', () => {
      const [squat] = sequenceOf(flowOf([SQUAT, PRANCHA]))

      expect({ setsTotal: squat?.setsTotal, warmupSets: squat?.warmupSets }).toEqual({
        setsTotal: 1,
        warmupSets: 2,
      })
    })
  })

  describe('When the athlete ends the workout after only warming up', () => {
    it('Then the workout is discarded', () => {
      const warmed = tapNext(flowOf([SQUAT, PRANCHA]), 2)
      const ended = workoutFlowReducer(
        workoutFlowReducer(warmed, { type: 'openSheet', sheet: 'confirmEnd' }),
        { type: 'end', nowMs: T0 + 5 * STEP_MS },
      )

      expect({ phase: ended.phase, finish: ended.finish }).toEqual({
        phase: 'discarded',
        finish: null,
      })
    })
  })
})

describe('Given an exercise with no warm-up', () => {
  describe('When the athlete opens it', () => {
    it('Then the screen shows work set 1', () => {
      expect(warmupOf(flowOf([SUPINO_RETO, PRANCHA]))).toBeNull()
    })
  })
})

describe('Given a copy of the timed prancha that carries 2 warm-up sets', () => {
  describe('When the athlete opens it', () => {
    it('Then the screen shows work set 1, as a timed exercise has no warm-up', () => {
      expect(warmupOf(flowOf([{ ...PRANCHA, warmupSets: 2 }, SUPINO_RETO]))).toBeNull()
    })
  })
})

describe('Given a workout saved before the warm-up, with work set 1 of agachamento-livre', () => {
  describe('When the app restores it with a copy that now carries 2 warm-up sets', () => {
    it('Then the warm-up that was left does not show and the list of warm-up sets is empty', () => {
      const noWarmup = { ...SQUAT, sets: 3, restSeconds: 0, warmupSets: 0 }
      const saved = tapNext(flowOf([noWarmup, PRANCHA]), 1)
      const { recordedWarmups: _warmups, ...savedBefore } = {
        ...saved,
        session: {
          ...saved.session,
          day: todayDay('A', null, [{ ...noWarmup, warmupSets: 2 }, PRANCHA]),
        },
      }

      const restored = restoreWorkoutFlow(savedBefore as WorkoutFlowState, T0 + 10 * STEP_MS)

      expect({ warmup: warmupOf(restored), warmups: restored.recordedWarmups }).toEqual({
        warmup: null,
        warmups: [],
      })
    })
  })
})
