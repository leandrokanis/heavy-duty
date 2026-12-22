import { describe, expect, it } from 'vitest'
import { createProgramTestApp } from '../../test/programs.js'
import { addExercise } from '../catalog/exercise.service.js'
import { addMuscle } from '../catalog/muscle.service.js'
import { addPlannedExercise, addProgramDay, createProgram } from '../programs/program.service.js'
import type { Today } from '../workouts/workouts.schemas.js'
import { gameReplayOf } from './progress.rules.js'
import { listMuscleGroupLevels, loadProgressSets } from './progress.service.js'
import { GAME_PARAMETERS } from './windows.config.js'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000701'
const STARTED_AT = '2026-11-21T18:30:00.000Z'

// Letter A with agachamento-livre alone: 3 x 4 at 60 kg and RPE 8, so a set at the plan fills
// 20 points of the quadriceps bar (D54) and yields 10 points.
async function givenSquatAtRpeEight() {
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
      sets: 3,
      targetReps: 4,
      loadG: 60000,
      restSeconds: 180,
      targetRpeTenths: 80,
    },
    clock.now(),
  )
  const today = (await (await app.request('/api/today')).json()) as Today
  const squat = today.days[0]?.exercises[0]
  if (!squat) throw new Error('Missing agachamento-livre in fixture')
  return { ...testApp, programId: program.id, squat }
}

type Fixture = Awaited<ReturnType<typeof givenSquatAtRpeEight>>

async function recordSquatSet(fixture: Fixture, rpeTenths?: number) {
  const response = await fixture.app.request(`/api/workouts/${WORKOUT_ID}/sets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: '0193a1b2-0000-7000-8000-000000000702',
      workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
      plannedExerciseId: fixture.squat.plannedExerciseId,
      exerciseId: fixture.squat.exercise.id,
      setNumber: 1,
      loadG: 60000,
      reps: 4,
      performedAt: '2026-11-21T18:31:00.000Z',
      ...(rpeTenths === undefined ? {} : { rpeTenths }),
    }),
  })
  expect(response.status).toBe(201)
}

function gameOf(fixture: Fixture) {
  const now = new Date('2026-11-21T19:00:00.000Z')
  const { setPoints } = gameReplayOf(loadProgressSets(fixture.db), GAME_PARAMETERS, now.getTime())
  const quadriceps = listMuscleGroupLevels(fixture.db, now).groups.find(
    (group) => group.muscleGroup.slug === 'quadriceps',
  )
  return { setPoints: setPoints.map((set) => set.points), groupPoints: quadriceps?.points }
}

describe('Given agachamento-livre with a target RPE of 8', () => {
  describe('When the set meets the plan at RPE 8', () => {
    it('Then it yields the full 10 points and 20 points of the bar', async () => {
      const fixture = await givenSquatAtRpeEight()

      await recordSquatSet(fixture, 80)

      expect(gameOf(fixture)).toEqual({ setPoints: [10], groupPoints: 20 })
    })
  })

  describe('When the set meets the plan at RPE 5', () => {
    it('Then it yields half of the points and of the gain of the group', async () => {
      const fixture = await givenSquatAtRpeEight()

      await recordSquatSet(fixture, 50)

      expect(gameOf(fixture)).toEqual({ setPoints: [5], groupPoints: 10 })
    })
  })

  describe('When the set meets the plan with no RPE, as before F21', () => {
    it('Then it yields the full points, as before', async () => {
      const fixture = await givenSquatAtRpeEight()

      await recordSquatSet(fixture)

      expect(gameOf(fixture)).toEqual({ setPoints: [10], groupPoints: 20 })
    })
  })
})
