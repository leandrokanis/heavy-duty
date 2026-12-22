import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { workoutSets } from '../../db/schema.js'
import { createProgramTestApp } from '../../test/programs.js'
import { recordWorkout } from '../../test/workouts.js'
import { addExercise } from '../catalog/exercise.service.js'
import { addMuscle } from '../catalog/muscle.service.js'
import { setOneRepMax } from '../prescription/one-rep-max.service.js'
import {
  addPlannedExercise,
  addProgramDay,
  createProgram,
  updatePlannedExercise,
} from '../programs/program.service.js'
import type { MuscleGroupLevels } from '../windows/windows.schemas.js'
import type { Today } from './workouts.schemas.js'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const STARTED_AT = '2026-11-21T18:30:00.000Z'

// Letter A with agachamento-livre: 4 x 4 at 60 kg in the program, RPE 7 and 75% to 80%.
async function givenPrescribedSquat(options: { oneRepMaxG?: number } = {}) {
  const testApp = createProgramTestApp()
  const { app, db, clock } = testApp
  addMuscle(db, { name: 'vasto lateral', muscleGroupSlug: 'quadriceps' })
  addExercise(db, {
    name: 'Agachamento livre',
    kind: 'reps',
    primaryMuscleSlugs: ['vasto-lateral'],
  })
  const program = createProgram(db, { name: 'Programa 1', goal: 'strength' }, clock.now())
  addProgramDay(db, program.id, { letter: 'A' }, clock.now())
  addPlannedExercise(
    db,
    program.id,
    'A',
    {
      exerciseSlug: 'agachamento-livre',
      sets: 4,
      targetReps: 4,
      loadG: 60000,
      restSeconds: 180,
      targetRpeTenths: 70,
      oneRepMaxMinPermille: 750,
      oneRepMaxMaxPermille: 800,
    },
    clock.now(),
  )
  if (options.oneRepMaxG !== undefined) {
    setOneRepMax(
      db,
      { exerciseSlug: 'agachamento-livre', oneRepMaxG: options.oneRepMaxG },
      clock.now(),
    )
  }
  const today = (await (await app.request('/api/today')).json()) as Today
  const squat = today.days[0]?.exercises[0]
  if (!squat) throw new Error('Missing agachamento-livre in fixture')
  return {
    ...testApp,
    programId: program.id,
    plannedExerciseId: squat.plannedExerciseId,
    exerciseId: squat.exercise.id,
  }
}

type Fixture = Awaited<ReturnType<typeof givenPrescribedSquat>>

function postSquatSet(fixture: Fixture, setNumber: number, loadG: number) {
  return fixture.app.request(`/api/workouts/${WORKOUT_ID}/sets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: `0193a1b2-0000-7000-8000-00000000050${setNumber}`,
      workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
      plannedExerciseId: fixture.plannedExerciseId,
      exerciseId: fixture.exerciseId,
      setNumber,
      loadG,
      reps: 4,
      performedAt: `2026-11-21T18:3${setNumber}:00.000Z`,
    }),
  })
}

function frozenPlanOf(fixture: Fixture) {
  return fixture.db
    .select({
      plannedLoadG: workoutSets.plannedLoadG,
      targetRpeTenths: workoutSets.targetRpeTenths,
    })
    .from(workoutSets)
    .where(eq(workoutSets.workoutId, WORKOUT_ID))
    .orderBy(workoutSets.setNumber)
    .all()
}

async function quadricepsPointsOf(fixture: Fixture): Promise<number | undefined> {
  const levels = (await (await fixture.app.request('/api/levels')).json()) as MuscleGroupLevels
  return levels.groups.find((group) => group.muscleGroup.slug === 'quadriceps')?.points
}

describe('Given agachamento-livre with RPE 7, the range of 75% to 80% and an informed 1RM of 140 kg', () => {
  describe('When the first set is recorded at the target load of 105 kg', () => {
    it('Then the set freezes the target load of 105 kg and RPE 7 as its plan', async () => {
      const fixture = await givenPrescribedSquat({ oneRepMaxG: 140000 })

      await postSquatSet(fixture, 1, 105000)

      expect(frozenPlanOf(fixture)).toEqual([{ plannedLoadG: 105000, targetRpeTenths: 70 }])
    })
  })

  describe('When the first set is recorded and the second one comes after the work set of the first', () => {
    it('Then both sets freeze the target load of the start of the workout', async () => {
      const fixture = await givenPrescribedSquat({ oneRepMaxG: 140000 })

      await postSquatSet(fixture, 1, 105000)
      await postSquatSet(fixture, 2, 107500)

      expect(frozenPlanOf(fixture)).toEqual([
        { plannedLoadG: 105000, targetRpeTenths: 70 },
        { plannedLoadG: 105000, targetRpeTenths: 70 },
      ])
    })
  })

  describe('When the set is recorded and the planner changes the range to 80% to 85%', () => {
    it('Then the points of the set stay on the plan of 105 kg', async () => {
      const fixture = await givenPrescribedSquat({ oneRepMaxG: 140000 })
      await postSquatSet(fixture, 1, 105000)
      const pointsBefore = await quadricepsPointsOf(fixture)

      updatePlannedExercise(fixture.db, fixture.programId, 'A', 'agachamento-livre', {
        oneRepMaxMinPermille: 800,
        oneRepMaxMaxPermille: 850,
      })

      expect({ plan: frozenPlanOf(fixture), points: await quadricepsPointsOf(fixture) }).toEqual({
        plan: [{ plannedLoadG: 105000, targetRpeTenths: 70 }],
        points: pointsBefore,
      })
    })
  })
})

describe('Given agachamento-livre with the range and no 1RM', () => {
  describe('When the first set is recorded', () => {
    it('Then the set freezes the load of the program, as with no range', async () => {
      const fixture = await givenPrescribedSquat()

      await postSquatSet(fixture, 1, 60000)

      expect(frozenPlanOf(fixture)).toEqual([{ plannedLoadG: 60000, targetRpeTenths: 70 }])
    })
  })
})

describe('Given agachamento-livre with the range, an informed 1RM and a work set of 100 kg x 5 at RPE 8 from an earlier workout', () => {
  describe('When two sets of the new workout are recorded', () => {
    it('Then both freeze the target load of 92.5 kg by the estimate of 123.3 kg, without the sets of the workout itself', async () => {
      const fixture = await givenPrescribedSquat({ oneRepMaxG: 140000 })
      recordWorkout(
        fixture.db,
        {
          programId: fixture.programId,
          letter: 'A',
          startedAt: '2026-11-18T18:30:00.000Z',
          finishedAt: '2026-11-18T19:30:00.000Z',
          endReason: 'completed',
          sets: [{ exerciseSlug: 'agachamento-livre', loadG: 100000, reps: 5, rpeTenths: 80 }],
        },
        fixture.clock.now(),
      )

      await postSquatSet(fixture, 1, 120000)
      await postSquatSet(fixture, 2, 120000)

      expect(frozenPlanOf(fixture)).toEqual([
        { plannedLoadG: 92500, targetRpeTenths: 70 },
        { plannedLoadG: 92500, targetRpeTenths: 70 },
      ])
    })
  })
})
