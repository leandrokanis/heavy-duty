import { describe, expect, it } from 'vitest'
import { createProgramTestApp, type ProgramTestApp } from '../../test/programs.js'
import type { Today, WorkoutHistory } from './workouts.schemas.js'

type App = ProgramTestApp['app']

const FROM = '2026-11-16T03:00:00.000Z'
const TO = '2026-11-23T03:00:00.000Z'

function sendJson(app: App, method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function uuidOf(n: number): string {
  return `0193a1b2-0000-7000-8000-${String(n).padStart(12, '0')}`
}

type Fixture = ProgramTestApp & {
  programId: string
  refs: { plannedExerciseId: string; exerciseId: string }
}

// Letter 'A' with supino-reto, 2 warm-up sets and 1 work set of 5 reps at 40000 g.
async function givenSupinoWithTwoWarmups(): Promise<Fixture> {
  const testApp = createProgramTestApp()
  const { app } = testApp
  const created = await sendJson(app, 'POST', '/api/programs', {
    name: 'Programa 1',
    goal: 'strength',
  })
  const programId = ((await created.json()) as { id: string }).id
  await sendJson(app, 'POST', `/api/programs/${programId}/days`, { letter: 'A' })
  await sendJson(app, 'POST', `/api/programs/${programId}/days/A/exercises`, {
    exerciseSlug: 'supino-reto',
    sets: 1,
    targetReps: 5,
    loadG: 40000,
    restSeconds: 180,
    warmupSets: 2,
  })
  const today = (await (await app.request('/api/today')).json()) as Today
  const planned = today.days[0]?.exercises[0] as Today['days'][number]['exercises'][number]
  return {
    ...testApp,
    programId,
    refs: { plannedExerciseId: planned.plannedExerciseId, exerciseId: planned.exercise.id },
  }
}

type Warmup = { warmupNumber: number; loadG: number; reps: number }

// One workout per call, on 2026-11-20 + day: the warm-up sets, then set 1.
async function recordWorkout(fixture: Fixture, n: number, warmups: Warmup[], day = 0) {
  const workoutId = uuidOf(600 + n)
  const date = `2026-11-${20 + day}`
  const workout = { programId: fixture.programId, letter: 'A', startedAt: `${date}T08:00:00.000Z` }
  for (const warmup of warmups) {
    await sendJson(fixture.app, 'POST', `/api/workouts/${workoutId}/warmup-sets`, {
      id: uuidOf(700 + 10 * n + warmup.warmupNumber),
      workout,
      ...fixture.refs,
      ...warmup,
      performedAt: `${date}T08:0${warmup.warmupNumber}:00.000Z`,
    })
  }
  await sendJson(fixture.app, 'POST', `/api/workouts/${workoutId}/sets`, {
    id: uuidOf(500 + n),
    workout,
    ...fixture.refs,
    setNumber: 1,
    loadG: 40000,
    reps: 5,
    performedAt: `${date}T08:10:00.000Z`,
  })
  return workoutId
}

async function supinoOfToday(app: App) {
  const today = (await (await app.request('/api/today')).json()) as Today
  return today.days[0]?.exercises[0]
}

const FIRST_WARMUPS: Warmup[] = [
  { warmupNumber: 1, loadG: 20000, reps: 10 },
  { warmupNumber: 2, loadG: 30000, reps: 6 },
]

describe('Given supino-reto with 2 warm-up sets in the program and no workout', () => {
  describe('When the app reads the workout of the day', () => {
    it('Then supino-reto shows 2 warm-up sets and no warm-up of a last workout', async () => {
      const { app } = await givenSupinoWithTwoWarmups()

      const supino = await supinoOfToday(app)

      expect({ warmupSets: supino?.warmupSets, lastWarmups: supino?.lastWarmups }).toEqual({
        warmupSets: 2,
        lastWarmups: [],
      })
    })
  })
})

describe('Given a workout with warm-up 1 at 20000 g x 10 and warm-up 2 at 30000 g x 6', () => {
  describe('When the app reads the workout of the day', () => {
    it('Then supino-reto starts each warm-up from the values of that workout', async () => {
      const fixture = await givenSupinoWithTwoWarmups()
      await recordWorkout(fixture, 1, FIRST_WARMUPS)

      const supino = await supinoOfToday(fixture.app)

      expect(supino?.lastWarmups).toEqual(FIRST_WARMUPS)
    })
  })

  describe('When a later workout records only warm-up 1 at 22500 g x 8', () => {
    it('Then supino-reto takes the warm-up of the later workout', async () => {
      const fixture = await givenSupinoWithTwoWarmups()
      await recordWorkout(fixture, 1, FIRST_WARMUPS)
      await recordWorkout(fixture, 2, [{ warmupNumber: 1, loadG: 22500, reps: 8 }], 1)

      const supino = await supinoOfToday(fixture.app)

      expect(supino?.lastWarmups).toEqual([{ warmupNumber: 1, loadG: 22500, reps: 8 }])
    })
  })

  describe('When the app reads the history of the week', () => {
    it('Then supino-reto shows the 2 warm-up sets apart from its work set', async () => {
      const fixture = await givenSupinoWithTwoWarmups()
      await recordWorkout(fixture, 1, FIRST_WARMUPS)

      const response = await fixture.app.request(`/api/workouts?from=${FROM}&to=${TO}`)

      const exercise = ((await response.json()) as WorkoutHistory).workouts[0]?.exercises[0]
      expect({
        sets: exercise?.sets.map(({ setNumber, loadG, reps }) => ({ setNumber, loadG, reps })),
        warmupSets: exercise?.warmupSets.map(({ warmupNumber, loadG, reps, performedAt }) => ({
          warmupNumber,
          loadG,
          reps,
          performedAt,
        })),
      }).toEqual({
        sets: [{ setNumber: 1, loadG: 40000, reps: 5 }],
        warmupSets: [
          { ...FIRST_WARMUPS[0], performedAt: '2026-11-20T08:01:00.000Z' },
          { ...FIRST_WARMUPS[1], performedAt: '2026-11-20T08:02:00.000Z' },
        ],
      })
    })
  })

  describe('When the planner calls list_workouts for the week', () => {
    it('Then supino-reto shows the 2 warm-up sets apart from its work set', async () => {
      const fixture = await givenSupinoWithTwoWarmups()
      await recordWorkout(fixture, 1, FIRST_WARMUPS)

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
          params: { name: 'list_workouts', arguments: { from: FROM, to: TO } },
        }),
      })

      const result = (await response.json()) as { result: { structuredContent: WorkoutHistory } }
      const exercise = result.result.structuredContent.workouts[0]?.exercises[0]
      expect({
        sets: exercise?.sets.length,
        warmups: exercise?.warmupSets.map(({ warmupNumber }) => warmupNumber),
      }).toEqual({ sets: 1, warmups: [1, 2] })
    })
  })
})

describe('Given a workout of supino-reto with only its work set', () => {
  describe('When the app reads the history of the week', () => {
    it('Then supino-reto shows no warm-up set', async () => {
      const fixture = await givenSupinoWithTwoWarmups()
      await recordWorkout(fixture, 1, [])

      const response = await fixture.app.request(`/api/workouts?from=${FROM}&to=${TO}`)

      const exercise = ((await response.json()) as WorkoutHistory).workouts[0]?.exercises[0]
      expect(exercise?.warmupSets).toEqual([])
    })
  })
})
