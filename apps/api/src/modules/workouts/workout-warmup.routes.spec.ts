import { describe, expect, it } from 'vitest'
import { workouts, workoutWarmupSets } from '../../db/schema.js'
import { createProgramTestApp, type ProgramTestApp } from '../../test/programs.js'
import type { Today } from './workouts.schemas.js'

type App = ProgramTestApp['app']

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const WARMUP_ID = '0193a1b2-0000-7000-8000-000000000701'
const OTHER_WARMUP_ID = '0193a1b2-0000-7000-8000-000000000702'
const SET_ID = '0193a1b2-0000-7000-8000-000000000501'
const STARTED_AT = '2026-11-21T18:30:00.000Z'
const PERFORMED_AT = '2026-11-21T18:31:05.000Z'

function sendJson(app: App, method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

type Ref = { plannedExerciseId: string; exerciseId: string }
type Fixture = ProgramTestApp & { programId: string; supino: Ref; prancha: Ref }

// Active program, letter 'A' with supino-reto 3 x 10 at 40000 g and 2 warm-up sets, and prancha 3 x 45 s.
async function givenProgramWithLetterA(): Promise<Fixture> {
  const testApp = createProgramTestApp()
  const { app } = testApp
  const created = await sendJson(app, 'POST', '/api/programs', {
    name: 'Programa 1',
    goal: 'hypertrophy',
  })
  const programId = ((await created.json()) as { id: string }).id
  await sendJson(app, 'POST', `/api/programs/${programId}/days`, { letter: 'A' })
  await sendJson(app, 'POST', `/api/programs/${programId}/days/A/exercises`, {
    exerciseSlug: 'supino-reto',
    sets: 3,
    targetReps: 10,
    loadG: 40000,
    restSeconds: 90,
    warmupSets: 2,
  })
  await sendJson(app, 'POST', `/api/programs/${programId}/days/A/exercises`, {
    exerciseSlug: 'prancha',
    sets: 3,
    targetSeconds: 45,
    loadG: 0,
    restSeconds: 60,
  })
  const today = (await (await app.request('/api/today')).json()) as Today
  const refOf = (slug: string): Ref => {
    const planned = today.days[0]?.exercises.find((item) => item.exercise.slug === slug)
    if (!planned) throw new Error(`Missing planned exercise in fixture: ${slug}`)
    return { plannedExerciseId: planned.plannedExerciseId, exerciseId: planned.exercise.id }
  }
  return { ...testApp, programId, supino: refOf('supino-reto'), prancha: refOf('prancha') }
}

function warmupBody(fixture: Fixture, overrides: Record<string, unknown> = {}) {
  return {
    id: WARMUP_ID,
    workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
    plannedExerciseId: fixture.supino.plannedExerciseId,
    exerciseId: fixture.supino.exerciseId,
    warmupNumber: 1,
    loadG: 20000,
    reps: 10,
    performedAt: PERFORMED_AT,
    ...overrides,
  }
}

function postWarmup(fixture: Fixture, body: unknown, workoutId: string = WORKOUT_ID) {
  return sendJson(fixture.app, 'POST', `/api/workouts/${workoutId}/warmup-sets`, body)
}

function postSupinoSet(fixture: Fixture) {
  return sendJson(fixture.app, 'POST', `/api/workouts/${WORKOUT_ID}/sets`, {
    id: SET_ID,
    workout: { programId: fixture.programId, letter: 'A', startedAt: STARTED_AT },
    plannedExerciseId: fixture.supino.plannedExerciseId,
    exerciseId: fixture.supino.exerciseId,
    setNumber: 1,
    loadG: 40000,
    reps: 10,
    performedAt: '2026-11-21T18:35:00.000Z',
  })
}

async function codeOf(response: Response) {
  return { status: response.status, code: ((await response.json()) as { code: string }).code }
}

function storedCounts(fixture: Fixture) {
  return {
    workouts: fixture.db.select().from(workouts).all().length,
    warmups: fixture.db.select().from(workoutWarmupSets).all().length,
  }
}

describe("Given the active program with letter 'A' and no workout", () => {
  describe('When the app sends warm-up 1 of supino-reto as the first item of the workout', () => {
    it('Then should respond 201 with the warm-up set and create the workout of letter A', async () => {
      const fixture = await givenProgramWithLetterA()

      const response = await postWarmup(fixture, warmupBody(fixture))

      expect({
        status: response.status,
        body: await response.json(),
        workout: fixture.db.select({ letter: workouts.letter }).from(workouts).all(),
      }).toEqual({
        status: 201,
        body: {
          id: WARMUP_ID,
          workoutId: WORKOUT_ID,
          exerciseId: fixture.supino.exerciseId,
          plannedExerciseId: fixture.supino.plannedExerciseId,
          warmupNumber: 1,
          loadG: 20000,
          reps: 10,
          performedAt: PERFORMED_AT,
        },
        workout: [{ letter: 'A' }],
      })
    })
  })

  describe.each([
    ['a negative load', { loadG: -2500 }, 'warmup_set_load_invalid'],
    ['0 reps', { reps: 0 }, 'warmup_set_reps_invalid'],
    ['warm-up number 0', { warmupNumber: 0 }, 'warmup_set_number_invalid'],
    ["letter '1'", { workout: { letter: '1' } }, 'program_day_letter_invalid'],
  ])('When the app sends a warm-up with %s', (_name, overrides, code) => {
    it(`Then should respond 400 ${code} and record no workout`, async () => {
      const fixture = await givenProgramWithLetterA()
      const base = warmupBody(fixture)
      const body = {
        ...base,
        ...overrides,
        workout: { ...base.workout, ...(overrides as { workout?: object }).workout },
      }

      const response = await postWarmup(fixture, body)

      expect({ ...(await codeOf(response)), ...storedCounts(fixture) }).toEqual({
        status: 400,
        code,
        workouts: 0,
        warmups: 0,
      })
    })
  })

  describe('When the app sends a warm-up of the timed prancha', () => {
    it('Then should respond 400 warmup_set_kind_invalid', async () => {
      const fixture = await givenProgramWithLetterA()

      const response = await postWarmup(fixture, warmupBody(fixture, fixture.prancha))

      expect(await codeOf(response)).toEqual({ status: 400, code: 'warmup_set_kind_invalid' })
    })
  })

  describe('When the app sends a warm-up whose exercise is not the one of the planned exercise', () => {
    it('Then should respond 400 workout_set_exercise_mismatch', async () => {
      const fixture = await givenProgramWithLetterA()

      const response = await postWarmup(
        fixture,
        warmupBody(fixture, { exerciseId: fixture.prancha.exerciseId }),
      )

      expect(await codeOf(response)).toEqual({ status: 400, code: 'workout_set_exercise_mismatch' })
    })
  })

  describe('When the app sends a warm-up of a planned exercise that is not in the letter', () => {
    it('Then should respond 422 planned_exercise_not_found', async () => {
      const fixture = await givenProgramWithLetterA()

      const response = await postWarmup(
        fixture,
        warmupBody(fixture, { plannedExerciseId: '0193a1b2-0000-7000-8000-000000000999' }),
      )

      expect(await codeOf(response)).toEqual({ status: 422, code: 'planned_exercise_not_found' })
    })
  })
})

describe('Given warm-up 1 of supino-reto recorded with id X in workout W', () => {
  async function givenWarmupRecorded() {
    const fixture = await givenProgramWithLetterA()
    await postWarmup(fixture, warmupBody(fixture))
    return fixture
  }

  describe('When the app sends warm-up X again with the same values', () => {
    it('Then should respond 200 with the stored warm-up and keep one warm-up', async () => {
      const fixture = await givenWarmupRecorded()

      const response = await postWarmup(fixture, warmupBody(fixture))

      expect({
        status: response.status,
        id: ((await response.json()) as { id: string }).id,
        ...storedCounts(fixture),
      }).toEqual({ status: 200, id: WARMUP_ID, workouts: 1, warmups: 1 })
    })
  })

  describe('When the app sends warm-up X again with another load', () => {
    it('Then should respond 409 warmup_set_id_conflict', async () => {
      const fixture = await givenWarmupRecorded()

      const response = await postWarmup(fixture, warmupBody(fixture, { loadG: 25000 }))

      expect(await codeOf(response)).toEqual({ status: 409, code: 'warmup_set_id_conflict' })
    })
  })

  describe('When another warm-up with another id arrives for warm-up number 1', () => {
    it('Then should respond 409 warmup_set_duplicated', async () => {
      const fixture = await givenWarmupRecorded()

      const response = await postWarmup(fixture, warmupBody(fixture, { id: OTHER_WARMUP_ID }))

      expect(await codeOf(response)).toEqual({ status: 409, code: 'warmup_set_duplicated' })
    })
  })

  describe('When warm-up 2 arrives with another start of the workout', () => {
    it('Then should respond 409 workout_conflict', async () => {
      const fixture = await givenWarmupRecorded()
      const body = warmupBody(fixture, { id: OTHER_WARMUP_ID, warmupNumber: 2 })

      const response = await postWarmup(fixture, {
        ...body,
        workout: { ...body.workout, startedAt: '2026-11-21T18:00:00.000Z' },
      })

      expect(await codeOf(response)).toEqual({ status: 409, code: 'workout_conflict' })
    })
  })

  describe('When set 1 of supino-reto arrives for the same workout', () => {
    it('Then should respond 201, in the workout the warm-up created', async () => {
      const fixture = await givenWarmupRecorded()

      const response = await postSupinoSet(fixture)

      expect({ status: response.status, ...storedCounts(fixture) }).toEqual({
        status: 201,
        workouts: 1,
        warmups: 1,
      })
    })
  })
})

describe('Given set 1 of supino-reto recorded in workout W', () => {
  describe('When warm-up 2 of supino-reto arrives for W', () => {
    it('Then should respond 409 warmup_after_work_set', async () => {
      const fixture = await givenProgramWithLetterA()
      await postSupinoSet(fixture)

      const response = await postWarmup(fixture, warmupBody(fixture, { warmupNumber: 2 }))

      expect(await codeOf(response)).toEqual({ status: 409, code: 'warmup_after_work_set' })
    })
  })
})
