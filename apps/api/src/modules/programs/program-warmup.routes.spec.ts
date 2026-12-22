import { describe, expect, it } from 'vitest'
import { createProgramTestApp } from '../../test/programs.js'
import type { PlannedExercise, Program } from './programs.schemas.js'

type App = ReturnType<typeof createProgramTestApp>['app']

function sendJson(app: App, method: string, path: string, body: Record<string, unknown>) {
  return app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function plannedIn(program: Program, slug: string): PlannedExercise | undefined {
  return program.days[0]?.exercises.find((planned) => planned.exercise.slug === slug)
}

const SUPINO = {
  exerciseSlug: 'supino-reto',
  sets: 1,
  targetReps: 5,
  loadG: 100000,
  restSeconds: 180,
}
const PRANCHA = { exerciseSlug: 'prancha', sets: 3, targetSeconds: 45, loadG: 0, restSeconds: 60 }

async function givenProgramWithDayA() {
  const testApp = createProgramTestApp()
  const created = await sendJson(testApp.app, 'POST', '/api/programs', {
    name: 'Programa 1',
    goal: 'strength',
  })
  const { id } = (await created.json()) as Program
  await sendJson(testApp.app, 'POST', `/api/programs/${id}/days`, { letter: 'A' })
  return { ...testApp, programId: id }
}

async function addToA(app: App, programId: string, body: Record<string, unknown>) {
  return sendJson(app, 'POST', `/api/programs/${programId}/days/A/exercises`, body)
}

async function patchInA(app: App, programId: string, slug: string, body: Record<string, unknown>) {
  return sendJson(app, 'PATCH', `/api/programs/${programId}/days/A/exercises/${slug}`, body)
}

async function codeOf(response: Response) {
  return { status: response.status, code: ((await response.json()) as { code: string }).code }
}

describe('Given a program with letter A', () => {
  describe('When supino-reto is added with 4 warm-up sets', () => {
    it('Then the program shows the 4 warm-up sets', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, { ...SUPINO, warmupSets: 4 })

      const program = (await response.json()) as Program
      expect(plannedIn(program, 'supino-reto')?.warmupSets).toBe(4)
    })
  })

  describe('When supino-reto is added with no warm-up', () => {
    it('Then the program shows 0 warm-up sets', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, SUPINO)

      const program = (await response.json()) as Program
      expect(plannedIn(program, 'supino-reto')?.warmupSets).toBe(0)
    })
  })

  describe.each([
    ['11 warm-up sets', { ...SUPINO, warmupSets: 11 }],
    ['a negative warm-up', { ...SUPINO, warmupSets: -1 }],
    ['a fraction of warm-up', { ...SUPINO, warmupSets: 1.5 }],
    ['a warm-up on a timed exercise', { ...PRANCHA, warmupSets: 1 }],
  ])('When an exercise is added with %s', (_name, body) => {
    it('Then the API refuses it with planned_exercise_warmup_invalid', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, body)

      expect(await codeOf(response)).toEqual({
        status: 400,
        code: 'planned_exercise_warmup_invalid',
      })
    })
  })

  describe('When the timed prancha is added with 0 warm-up sets', () => {
    it('Then the program takes it', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, { ...PRANCHA, warmupSets: 0 })

      expect(response.status).toBe(201)
    })
  })

  describe('Given supino-reto in the letter with 4 warm-up sets', () => {
    async function givenSquatWithWarmups() {
      const testApp = await givenProgramWithDayA()
      await addToA(testApp.app, testApp.programId, { ...SUPINO, warmupSets: 4 })
      return testApp
    }

    describe('When the planner changes it to 2 warm-up sets', () => {
      it('Then the program shows 2', async () => {
        const { app, programId } = await givenSquatWithWarmups()

        const response = await patchInA(app, programId, 'supino-reto', { warmupSets: 2 })

        const program = (await response.json()) as Program
        expect(plannedIn(program, 'supino-reto')?.warmupSets).toBe(2)
      })
    })

    describe('When the planner sends a null warm-up', () => {
      it('Then the program shows 0', async () => {
        const { app, programId } = await givenSquatWithWarmups()

        const response = await patchInA(app, programId, 'supino-reto', { warmupSets: null })

        const program = (await response.json()) as Program
        expect(plannedIn(program, 'supino-reto')?.warmupSets).toBe(0)
      })
    })

    describe('When the planner changes only the load', () => {
      it('Then the warm-up stays', async () => {
        const { app, programId } = await givenSquatWithWarmups()

        const response = await patchInA(app, programId, 'supino-reto', { loadG: 102500 })

        const program = (await response.json()) as Program
        expect(plannedIn(program, 'supino-reto')?.warmupSets).toBe(4)
      })
    })
  })

  describe('Given the timed prancha in the letter', () => {
    describe('When the planner gives it 1 warm-up set', () => {
      it('Then the API refuses it with planned_exercise_warmup_invalid', async () => {
        const { app, programId } = await givenProgramWithDayA()
        await addToA(app, programId, PRANCHA)

        const response = await patchInA(app, programId, 'prancha', { warmupSets: 1 })

        expect(await codeOf(response)).toEqual({
          status: 400,
          code: 'planned_exercise_warmup_invalid',
        })
      })
    })
  })
})
