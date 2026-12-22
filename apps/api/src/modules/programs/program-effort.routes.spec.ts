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

function effortOf(planned: PlannedExercise | undefined) {
  return {
    targetRpeTenths: planned?.targetRpeTenths,
    oneRepMaxMinPermille: planned?.oneRepMaxMinPermille,
    oneRepMaxMaxPermille: planned?.oneRepMaxMaxPermille,
  }
}

const SUPINO = {
  exerciseSlug: 'supino-reto',
  sets: 4,
  targetReps: 4,
  loadG: 60000,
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

describe('Given a program with letter A', () => {
  describe('When supino-reto is added with RPE 7 and the range of 75% to 80%', () => {
    it('Then the program shows the target RPE and the range', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, {
        ...SUPINO,
        targetRpeTenths: 70,
        oneRepMaxMinPermille: 750,
        oneRepMaxMaxPermille: 800,
      })

      expect(effortOf(plannedIn((await response.json()) as Program, 'supino-reto'))).toEqual({
        targetRpeTenths: 70,
        oneRepMaxMinPermille: 750,
        oneRepMaxMaxPermille: 800,
      })
    })
  })

  describe('When supino-reto is added with no prescription', () => {
    it('Then the program shows no target RPE nor range', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, SUPINO)

      expect(effortOf(plannedIn((await response.json()) as Program, 'supino-reto'))).toEqual({
        targetRpeTenths: null,
        oneRepMaxMinPermille: null,
        oneRepMaxMaxPermille: null,
      })
    })
  })

  describe.each([
    ['an RPE off the half point', { targetRpeTenths: 72 }, 'planned_exercise_rpe_invalid'],
    ['an RPE below 1', { targetRpeTenths: 5 }, 'planned_exercise_rpe_invalid'],
    ['an RPE above 10', { targetRpeTenths: 105 }, 'planned_exercise_rpe_invalid'],
    ['an RPE given as a fraction', { targetRpeTenths: 7.5 }, 'planned_exercise_rpe_invalid'],
    [
      'a minimum above the maximum',
      { oneRepMaxMinPermille: 800, oneRepMaxMaxPermille: 750 },
      'planned_exercise_one_rep_max_invalid',
    ],
    ['only the minimum', { oneRepMaxMinPermille: 750 }, 'planned_exercise_one_rep_max_invalid'],
    [
      'a range above 100%',
      { oneRepMaxMinPermille: 900, oneRepMaxMaxPermille: 1001 },
      'planned_exercise_one_rep_max_invalid',
    ],
    [
      'a range of 0%',
      { oneRepMaxMinPermille: 0, oneRepMaxMaxPermille: 800 },
      'planned_exercise_one_rep_max_invalid',
    ],
  ])('When supino-reto is added with %s', (_name, effort, code) => {
    it(`Then the API refuses it with ${code}`, async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, { ...SUPINO, ...effort })

      expect({
        status: response.status,
        code: ((await response.json()) as { code: string }).code,
      }).toEqual({ status: 400, code })
    })
  })

  describe('When prancha, a timed exercise, is added with a range', () => {
    it('Then the API refuses it with planned_exercise_one_rep_max_invalid', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, {
        ...PRANCHA,
        oneRepMaxMinPermille: 750,
        oneRepMaxMaxPermille: 800,
      })

      expect({
        status: response.status,
        code: ((await response.json()) as { code: string }).code,
      }).toEqual({ status: 400, code: 'planned_exercise_one_rep_max_invalid' })
    })
  })

  describe('When prancha is added with RPE 8', () => {
    it('Then the program shows the target RPE', async () => {
      const { app, programId } = await givenProgramWithDayA()

      const response = await addToA(app, programId, { ...PRANCHA, targetRpeTenths: 80 })

      expect(plannedIn((await response.json()) as Program, 'prancha')?.targetRpeTenths).toBe(80)
    })
  })
})

describe('Given supino-reto in letter A with RPE 7 and the range of 75% to 80%', () => {
  async function givenPrescribedSupino() {
    const testApp = await givenProgramWithDayA()
    await addToA(testApp.app, testApp.programId, {
      ...SUPINO,
      targetRpeTenths: 70,
      oneRepMaxMinPermille: 750,
      oneRepMaxMaxPermille: 800,
    })
    return testApp
  }

  describe('When PATCH changes the range to 80% to 85%', () => {
    it('Then the range changes and the target RPE stays', async () => {
      const { app, programId } = await givenPrescribedSupino()

      const response = await patchInA(app, programId, 'supino-reto', {
        oneRepMaxMinPermille: 800,
        oneRepMaxMaxPermille: 850,
      })

      expect(effortOf(plannedIn((await response.json()) as Program, 'supino-reto'))).toEqual({
        targetRpeTenths: 70,
        oneRepMaxMinPermille: 800,
        oneRepMaxMaxPermille: 850,
      })
    })
  })

  describe('When PATCH changes only the maximum to 82.5%', () => {
    it('Then the range keeps its minimum', async () => {
      const { app, programId } = await givenPrescribedSupino()

      const response = await patchInA(app, programId, 'supino-reto', { oneRepMaxMaxPermille: 825 })

      expect(effortOf(plannedIn((await response.json()) as Program, 'supino-reto'))).toEqual({
        targetRpeTenths: 70,
        oneRepMaxMinPermille: 750,
        oneRepMaxMaxPermille: 825,
      })
    })
  })

  describe('When PATCH clears the target RPE and the range with null', () => {
    it('Then the exercise has no prescription', async () => {
      const { app, programId } = await givenPrescribedSupino()

      const response = await patchInA(app, programId, 'supino-reto', {
        targetRpeTenths: null,
        oneRepMaxMinPermille: null,
        oneRepMaxMaxPermille: null,
      })

      expect(effortOf(plannedIn((await response.json()) as Program, 'supino-reto'))).toEqual({
        targetRpeTenths: null,
        oneRepMaxMinPermille: null,
        oneRepMaxMaxPermille: null,
      })
    })
  })

  describe('When PATCH clears only the minimum', () => {
    it('Then the API refuses it with planned_exercise_one_rep_max_invalid', async () => {
      const { app, programId } = await givenPrescribedSupino()

      const response = await patchInA(app, programId, 'supino-reto', { oneRepMaxMinPermille: null })

      expect({
        status: response.status,
        code: ((await response.json()) as { code: string }).code,
      }).toEqual({ status: 400, code: 'planned_exercise_one_rep_max_invalid' })
    })
  })

  describe('When PATCH sets an RPE of 9.5', () => {
    it('Then the target RPE is 95 tenths', async () => {
      const { app, programId } = await givenPrescribedSupino()

      const response = await patchInA(app, programId, 'supino-reto', { targetRpeTenths: 95 })

      expect(plannedIn((await response.json()) as Program, 'supino-reto')?.targetRpeTenths).toBe(95)
    })
  })
})
