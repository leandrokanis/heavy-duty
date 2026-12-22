import { describe, expect, it } from 'vitest'
import { createProgramTestApp } from '../../test/programs.js'
import { recordWorkout } from '../../test/workouts.js'
import { addExercise } from '../catalog/exercise.service.js'
import { addMuscle } from '../catalog/muscle.service.js'
import { setOneRepMax } from '../prescription/one-rep-max.service.js'
import { addPlannedExercise, addProgramDay, createProgram } from '../programs/program.service.js'
import type { Today, TodayExercise } from './workouts.schemas.js'

const SQUAT = {
  exerciseSlug: 'agachamento-livre',
  sets: 4,
  targetReps: 4,
  loadG: 60000,
  restSeconds: 180,
  targetRpeTenths: 70,
  oneRepMaxMinPermille: 750,
  oneRepMaxMaxPermille: 800,
}

const CURL = {
  exerciseSlug: 'rosca-direta',
  sets: 3,
  targetReps: 10,
  loadG: 12000,
  restSeconds: 90,
  targetRpeTenths: 80,
}

// Letter A with agachamento-livre (4 reps, RPE 7, 75% to 80%), rosca-direta (10 reps, RPE 8)
// and prancha (45 s, no prescription).
function givenProgramWithEffort() {
  const testApp = createProgramTestApp()
  const { db, clock } = testApp
  addMuscle(db, { name: 'vasto lateral', muscleGroupSlug: 'quadriceps' })
  addMuscle(db, { name: 'bíceps braquial', muscleGroupSlug: 'biceps' })
  addExercise(db, {
    name: 'Agachamento livre',
    kind: 'reps',
    primaryMuscleSlugs: ['vasto-lateral'],
  })
  addExercise(db, { name: 'Rosca direta', kind: 'reps', primaryMuscleSlugs: ['biceps-braquial'] })
  const program = createProgram(db, { name: 'Programa 1', goal: 'strength' }, clock.now())
  addProgramDay(db, program.id, { letter: 'A' }, clock.now())
  addPlannedExercise(db, program.id, 'A', SQUAT, clock.now())
  addPlannedExercise(db, program.id, 'A', CURL, clock.now())
  addPlannedExercise(
    db,
    program.id,
    'A',
    { exerciseSlug: 'prancha', sets: 3, targetSeconds: 45, loadG: 0, restSeconds: 60 },
    clock.now(),
  )
  return { ...testApp, programId: program.id }
}

async function todayExercise(app: ReturnType<typeof createProgramTestApp>['app'], slug: string) {
  const today = (await (await app.request('/api/today')).json()) as Today
  return today.days[0]?.exercises.find((planned) => planned.exercise.slug === slug) as TodayExercise
}

describe('Given agachamento-livre with RPE 7, the range of 75% to 80% and an informed 1RM of 140 kg', () => {
  describe('When GET /api/today is read', () => {
    it('Then the exercise shows RPE 7, the range, the inputs of the 1RM and the load of 105 kg', async () => {
      const { app, db, clock } = givenProgramWithEffort()
      setOneRepMax(db, { exerciseSlug: 'agachamento-livre', oneRepMaxG: 140000 }, clock.now())

      const squat = await todayExercise(app, 'agachamento-livre')

      expect({
        targetRpeTenths: squat.targetRpeTenths,
        oneRepMaxMinPermille: squat.oneRepMaxMinPermille,
        oneRepMaxMaxPermille: squat.oneRepMaxMaxPermille,
        oneRepMaxInput: squat.oneRepMaxInput,
        plannedLoadG: squat.plannedLoadG,
        loadG: squat.loadG,
        loadSource: squat.loadSource,
      }).toEqual({
        targetRpeTenths: 70,
        oneRepMaxMinPermille: 750,
        oneRepMaxMaxPermille: 800,
        oneRepMaxInput: { informedG: 140000, workSets: [] },
        plannedLoadG: 60000,
        loadG: 105000,
        loadSource: 'one_rep_max',
      })
    })
  })
})

describe('Given agachamento-livre with the range, an informed 1RM of 120 kg and work sets of 3 weeks', () => {
  const squatSet = (
    performedAt: string,
    loadG: number,
    reps: number,
    rpeTenths: number | null,
  ) => ({
    exerciseSlug: 'agachamento-livre',
    performedAt,
    loadG,
    reps,
    rpeTenths,
  })

  describe('When GET /api/today is read', () => {
    it('Then the inputs carry the RPE of each set and the load comes from the estimate', async () => {
      const { app, db, clock, programId } = givenProgramWithEffort()
      setOneRepMax(db, { exerciseSlug: 'agachamento-livre', oneRepMaxG: 120000 }, clock.now())
      const sets = [
        squatSet('2026-10-24T10:00:00.000Z', 100000, 5, 80),
        squatSet('2026-10-30T10:00:00.000Z', 110000, 5, null),
        squatSet('2026-11-07T10:00:00.000Z', 115000, 4, 90),
        squatSet('2026-11-20T10:00:00.000Z', 120000, 4, 80),
      ]
      for (const set of sets) {
        recordWorkout(
          db,
          { programId, letter: 'A', startedAt: set.performedAt, sets: [set] },
          clock.now(),
        )
      }

      const squat = await todayExercise(app, 'agachamento-livre')

      expect({
        workSets: squat.oneRepMaxInput?.workSets.map((set) => set.rpeTenths),
        loadG: squat.loadG,
        loadSource: squat.loadSource,
      }).toEqual({ workSets: [80, null, 90, 80], loadG: 105000, loadSource: 'one_rep_max' })
    })
  })
})

describe('Given agachamento-livre with the range and no 1RM', () => {
  describe('When GET /api/today is read', () => {
    it('Then the load comes from the program, as with no range', async () => {
      const { app } = givenProgramWithEffort()

      const squat = await todayExercise(app, 'agachamento-livre')

      expect({ loadG: squat.loadG, loadSource: squat.loadSource }).toEqual({
        loadG: 60000,
        loadSource: 'program',
      })
    })
  })
})

describe('Given rosca-direta with RPE 8, no range, and a past workout at 14 kg', () => {
  describe('When GET /api/today is read', () => {
    it('Then the exercise shows RPE 8 and the load of the last workout, with its work sets as inputs', async () => {
      const { app, db, clock, programId } = givenProgramWithEffort()
      recordWorkout(
        db,
        {
          programId,
          letter: 'A',
          startedAt: '2026-11-18T18:30:00.000Z',
          sets: [{ exerciseSlug: 'rosca-direta', loadG: 14000, reps: 10 }],
        },
        clock.now(),
      )

      const curl = await todayExercise(app, 'rosca-direta')

      expect({
        targetRpeTenths: curl.targetRpeTenths,
        oneRepMaxMinPermille: curl.oneRepMaxMinPermille,
        oneRepMaxInput: curl.oneRepMaxInput,
        loadG: curl.loadG,
        loadSource: curl.loadSource,
      }).toEqual({
        targetRpeTenths: 80,
        oneRepMaxMinPermille: null,
        oneRepMaxInput: {
          informedG: null,
          workSets: [
            { performedAt: '2026-11-18T18:30:00.000Z', loadG: 14000, reps: 10, rpeTenths: null },
          ],
        },
        loadG: 14000,
        loadSource: 'last_workout',
      })
    })
  })
})

describe('Given prancha, a timed exercise', () => {
  describe('When GET /api/today is read', () => {
    it('Then it has no target RPE and no inputs of the 1RM', async () => {
      const { app } = givenProgramWithEffort()

      const plank = await todayExercise(app, 'prancha')

      expect({
        targetRpeTenths: plank.targetRpeTenths,
        oneRepMaxInput: plank.oneRepMaxInput,
      }).toEqual({ targetRpeTenths: null, oneRepMaxInput: null })
    })
  })
})
