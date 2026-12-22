import { describe, expect, it } from 'vitest'
import { createProgramTestApp } from '../../test/programs.js'
import { addExercise } from '../catalog/exercise.service.js'
import { addMuscle } from '../catalog/muscle.service.js'
import { addPlannedExercise, addProgramDay, createProgram } from '../programs/program.service.js'
import type { Today, WorkoutSet } from './workouts.schemas.js'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const SET_ID = '0193a1b2-0000-7000-8000-000000000501'
const STARTED_AT = '2026-11-21T18:30:00.000Z'

// Letter A with rosca-direta: 3 x 10 at 14 kg and RPE 8.
async function givenCurlWithTargetRpe() {
  const testApp = createProgramTestApp()
  const { app, db, clock } = testApp
  addMuscle(db, { name: 'bíceps braquial', muscleGroupSlug: 'biceps' })
  addExercise(db, { name: 'Rosca direta', kind: 'reps', primaryMuscleSlugs: ['biceps-braquial'] })
  const program = createProgram(db, { name: 'Programa 1', goal: 'hypertrophy' }, clock.now())
  addProgramDay(db, program.id, { letter: 'A' }, clock.now())
  addPlannedExercise(
    db,
    program.id,
    'A',
    {
      exerciseSlug: 'rosca-direta',
      sets: 3,
      targetReps: 10,
      loadG: 14000,
      restSeconds: 90,
      targetRpeTenths: 80,
    },
    clock.now(),
  )
  const today = (await (await app.request('/api/today')).json()) as Today
  const curl = today.days[0]?.exercises[0]
  if (!curl) throw new Error('Missing rosca-direta in fixture')
  return {
    ...testApp,
    programId: program.id,
    plannedExerciseId: curl.plannedExerciseId,
    exerciseId: curl.exercise.id,
  }
}

type Fixture = Awaited<ReturnType<typeof givenCurlWithTargetRpe>>

function postCurlSet(fixture: Fixture, rpe: { rpeTenths?: number | null } = {}) {
  return fixture.app.request(`/api/workouts/${WORKOUT_ID}/sets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: SET_ID,
      workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
      plannedExerciseId: fixture.plannedExerciseId,
      exerciseId: fixture.exerciseId,
      setNumber: 1,
      loadG: 14000,
      reps: 10,
      performedAt: '2026-11-21T18:31:00.000Z',
      ...rpe,
    }),
  })
}

describe('Given rosca-direta with the target RPE 8', () => {
  describe('When the set is recorded with RPE 9.5', () => {
    it('Then the set keeps RPE 9.5', async () => {
      const fixture = await givenCurlWithTargetRpe()

      const response = await postCurlSet(fixture, { rpeTenths: 95 })

      expect(((await response.json()) as WorkoutSet).rpeTenths).toBe(95)
    })
  })

  describe('When the set is recorded with no RPE', () => {
    it('Then the set has no RPE', async () => {
      const fixture = await givenCurlWithTargetRpe()

      const response = await postCurlSet(fixture)

      expect(((await response.json()) as WorkoutSet).rpeTenths).toBeNull()
    })
  })

  describe.each([
    ['off the half point', 92],
    ['above 10', 105],
    ['below 1', 5],
  ])('When the set is recorded with an RPE %s', (_case, rpeTenths) => {
    it('Then the API refuses it with workout_set_rpe_invalid', async () => {
      const fixture = await givenCurlWithTargetRpe()

      const response = await postCurlSet(fixture, { rpeTenths })

      expect({ status: response.status, body: await response.json() }).toEqual({
        status: 400,
        body: {
          code: 'workout_set_rpe_invalid',
          message:
            'RPE inválido: informe de 10 a 100, em décimos de meio em meio ponto (95 para RPE 9,5)',
        },
      })
    })
  })

  describe('When the same set is sent again with the same RPE', () => {
    it('Then the API answers 200 with the stored set', async () => {
      const fixture = await givenCurlWithTargetRpe()
      await postCurlSet(fixture, { rpeTenths: 80 })

      const response = await postCurlSet(fixture, { rpeTenths: 80 })

      expect(response.status).toBe(200)
    })
  })

  describe('When the same set is sent again with another RPE', () => {
    it('Then the API answers 409 workout_set_id_conflict', async () => {
      const fixture = await givenCurlWithTargetRpe()
      await postCurlSet(fixture, { rpeTenths: 80 })

      const response = await postCurlSet(fixture, { rpeTenths: 90 })

      expect({
        status: response.status,
        code: ((await response.json()) as { code: string }).code,
      }).toEqual({ status: 409, code: 'workout_set_id_conflict' })
    })
  })
})

function patchCurlSet(fixture: Fixture, body: Record<string, unknown>) {
  return fixture.app.request(`/api/workouts/${WORKOUT_ID}/sets/${SET_ID}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function storedCurlSet(fixture: Fixture) {
  return fixture.db.$client
    .prepare(
      `SELECT set_number AS setNumber, performed_at AS performedAt, planned_load_g AS plannedLoadG,
         target_rpe_tenths AS targetRpeTenths, rpe_tenths AS rpeTenths, corrected_at AS correctedAt
       FROM workout_sets WHERE id = ?`,
    )
    .get(SET_ID)
}

async function givenCurlSetAtRpe8(): Promise<Fixture> {
  const fixture = await givenCurlWithTargetRpe()
  await postCurlSet(fixture, { rpeTenths: 80 })
  return fixture
}

describe('Given rosca-direta recorded with RPE 8', () => {
  describe('When the correction of the last set changes the RPE to 9', () => {
    it('Then the set has RPE 9 and keeps its number, its instant and its plan', async () => {
      const fixture = await givenCurlSetAtRpe8()

      await patchCurlSet(fixture, { loadG: 14000, reps: 10, rpeTenths: 90 })

      expect(storedCurlSet(fixture)).toEqual({
        setNumber: 1,
        performedAt: '2026-11-21T18:31:00.000Z',
        plannedLoadG: 14000,
        targetRpeTenths: 80,
        rpeTenths: 90,
        correctedAt: fixture.clock.now().toISOString(),
      })
    })
  })

  describe('When the correction comes with no RPE', () => {
    it('Then the set keeps RPE 8', async () => {
      const fixture = await givenCurlSetAtRpe8()

      const response = await patchCurlSet(fixture, { loadG: 15000, reps: 10 })

      expect(((await response.json()) as WorkoutSet).rpeTenths).toBe(80)
    })
  })

  describe('When the correction comes with a null RPE', () => {
    it('Then the set has no RPE', async () => {
      const fixture = await givenCurlSetAtRpe8()

      const response = await patchCurlSet(fixture, { loadG: 14000, reps: 10, rpeTenths: null })

      expect(((await response.json()) as WorkoutSet).rpeTenths).toBeNull()
    })
  })

  describe('When the correction comes with the RPE 9.3', () => {
    it('Then the API refuses it with workout_set_rpe_invalid', async () => {
      const fixture = await givenCurlSetAtRpe8()

      const response = await patchCurlSet(fixture, { loadG: 14000, reps: 10, rpeTenths: 93 })

      expect({
        status: response.status,
        code: ((await response.json()) as { code: string }).code,
      }).toEqual({ status: 400, code: 'workout_set_rpe_invalid' })
    })
  })
})
