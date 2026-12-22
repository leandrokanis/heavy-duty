import { describe, expect, it } from 'vitest'
import { addExercise } from '../../modules/catalog/exercise.service.js'
import { addMuscle } from '../../modules/catalog/muscle.service.js'
import {
  addPlannedExercise,
  addProgramDay,
  createProgram,
} from '../../modules/programs/program.service.js'
import type { Today } from '../../modules/workouts/workouts.schemas.js'
import { createProgramTestApp } from '../../test/programs.js'

type Fixture = Awaited<ReturnType<typeof givenCurlSetAtRpe8>>

type ToolResult = { structuredContent?: Record<string, unknown>; isError?: boolean }

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const SET_ID = '0193a1b2-0000-7000-8000-000000000501'

// Letter A with rosca-direta at RPE 8, and its first set recorded at 14 kg, 10 reps and RPE 8.
async function givenCurlSetAtRpe8() {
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
  await app.request(`/api/workouts/${WORKOUT_ID}/sets`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      id: SET_ID,
      workout: { programId: program.id, letter: 'A', startedAt: clock.now().toISOString() },
      plannedExerciseId: curl.plannedExerciseId,
      exerciseId: curl.exercise.id,
      setNumber: 1,
      loadG: 14000,
      reps: 10,
      performedAt: clock.now().toISOString(),
      rpeTenths: 80,
    }),
  })
  return testApp
}

async function callTool(fixture: Fixture, name: string, args: Record<string, unknown>) {
  const response = await fixture.app.request('/mcp', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  })
  return ((await response.json()) as { result: ToolResult }).result
}

const EDIT = { workoutId: WORKOUT_ID, setId: SET_ID, loadG: 14000, reps: 10 }

async function previewCodeOf(fixture: Fixture, args: Record<string, unknown>): Promise<string> {
  const preview = await callTool(fixture, 'update_workout_set', args)
  return preview.structuredContent?.confirmationCode as string
}

describe('Given rosca-direta recorded with RPE 8', () => {
  describe('When update_workout_set previews the RPE 9', () => {
    it('Then the preview shows RPE 8 before and RPE 9 after', async () => {
      const fixture = await givenCurlSetAtRpe8()

      const preview = await callTool(fixture, 'update_workout_set', { ...EDIT, rpeTenths: 90 })

      expect({
        before: preview.structuredContent?.before,
        after: preview.structuredContent?.after,
      }).toEqual({
        before: { loadG: 14000, reps: 10, seconds: null, rpeTenths: 80 },
        after: { loadG: 14000, reps: 10, seconds: null, rpeTenths: 90 },
      })
    })
  })

  describe('When update_workout_set applies the RPE 9 with the code of its preview', () => {
    it('Then the set has RPE 9', async () => {
      const fixture = await givenCurlSetAtRpe8()
      const confirmationCode = await previewCodeOf(fixture, { ...EDIT, rpeTenths: 90 })

      await callTool(fixture, 'update_workout_set', { ...EDIT, rpeTenths: 90, confirmationCode })

      const row = fixture.db.$client
        .prepare('SELECT rpe_tenths AS rpeTenths FROM workout_sets WHERE id = ?')
        .get(SET_ID)
      expect(row).toEqual({ rpeTenths: 90 })
    })
  })

  describe('When update_workout_set sends the code of the RPE 9 with the RPE 9.5', () => {
    it('Then the edit is refused as stale', async () => {
      const fixture = await givenCurlSetAtRpe8()
      const confirmationCode = await previewCodeOf(fixture, { ...EDIT, rpeTenths: 90 })

      const called = await callTool(fixture, 'update_workout_set', {
        ...EDIT,
        rpeTenths: 95,
        confirmationCode,
      })

      expect(called.isError).toBe(true)
    })
  })
})

type HistorySetOfTest = { rpeTenths: number | null; targetRpeTenths: number | null }

function historyOf(structured: Record<string, unknown> | undefined): HistorySetOfTest[] {
  const history = structured as {
    workouts: { exercises: { sets: HistorySetOfTest[] }[] }[]
  }
  return history.workouts.flatMap((workout) =>
    workout.exercises.flatMap(({ sets }) =>
      sets.map(({ rpeTenths, targetRpeTenths }) => ({ rpeTenths, targetRpeTenths })),
    ),
  )
}

describe('Given rosca-direta recorded with RPE 8 against the target RPE 8', () => {
  describe('When list_workouts is called', () => {
    it('Then each set shows its RPE and its target RPE', async () => {
      const fixture = await givenCurlSetAtRpe8()
      const from = new Date(fixture.clock.now().getTime() - 60_000).toISOString()
      const to = new Date(fixture.clock.now().getTime() + 60_000).toISOString()

      const listed = await callTool(fixture, 'list_workouts', { from, to })

      expect(historyOf(listed.structuredContent)).toEqual([{ rpeTenths: 80, targetRpeTenths: 80 }])
    })
  })

  describe('When GET /api/workouts is called for the interval of the workout', () => {
    it('Then each set shows its RPE and its target RPE', async () => {
      const fixture = await givenCurlSetAtRpe8()
      const from = new Date(fixture.clock.now().getTime() - 60_000).toISOString()
      const to = new Date(fixture.clock.now().getTime() + 60_000).toISOString()

      const response = await fixture.app.request(`/api/workouts?from=${from}&to=${to}`)

      expect(historyOf((await response.json()) as Record<string, unknown>)).toEqual([
        { rpeTenths: 80, targetRpeTenths: 80 },
      ])
    })
  })
})
