import { describe, expect, it } from 'vitest'
import { createProgramTestApp, type ProgramTestApp } from '../../test/programs.js'
import type { Today } from './workouts.schemas.js'

type App = ProgramTestApp['app']

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const STARTED_AT = '2026-11-21T09:00:00.000Z'
const FROM = '2026-11-16T03:00:00.000Z'
const TO = '2026-11-23T03:00:00.000Z'

function sendJson(app: App, method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

async function callTool(app: App, name: string, args: Record<string, unknown>) {
  const response = await app.request('/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  })
  return ((await response.json()) as { result?: { structuredContent?: unknown } }).result
    ?.structuredContent
}

function uuidOf(n: number): string {
  return `0193a1b2-0000-7000-8000-${String(n).padStart(12, '0')}`
}

// Letter 'A' with supino-reto: 4 warm-up sets and 1 work set of 5 reps at 40000 g. The warm-up sets
// go heavier and longer than the work set, so any of them in the count would change it.
async function givenWorkoutOfSupino(warmups: number) {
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
    warmupSets: 4,
  })
  const today = (await (await app.request('/api/today')).json()) as Today
  const planned = today.days[0]?.exercises[0] as Today['days'][number]['exercises'][number]
  const workout = { programId, letter: 'A', startedAt: STARTED_AT }
  for (let number = 1; number <= warmups; number += 1) {
    await sendJson(app, 'POST', `/api/workouts/${WORKOUT_ID}/warmup-sets`, {
      id: uuidOf(700 + number),
      workout,
      plannedExerciseId: planned.plannedExerciseId,
      exerciseId: planned.exercise.id,
      warmupNumber: number,
      loadG: 60000,
      reps: 12,
      performedAt: `2026-11-21T09:0${number}:00.000Z`,
    })
  }
  await sendJson(app, 'POST', `/api/workouts/${WORKOUT_ID}/sets`, {
    id: uuidOf(501),
    workout,
    plannedExerciseId: planned.plannedExerciseId,
    exerciseId: planned.exercise.id,
    setNumber: 1,
    loadG: 40000,
    reps: 5,
    performedAt: '2026-11-21T09:10:00.000Z',
  })
  return testApp
}

async function countsOf(app: App) {
  const today = (await (await app.request('/api/today')).json()) as Today
  const exercise = today.days[0]?.exercises[0]
  return {
    levels: await (await app.request('/api/levels')).json(),
    windows: await (await app.request('/api/windows')).json(),
    volume: await callTool(app, 'get_muscle_group_volume', { from: FROM, to: TO }),
    records: exercise?.records,
    loadG: exercise?.loadG,
  }
}

describe('Given supino-reto with 4 warm-up sets and 1 work set in the program', () => {
  describe('When the athlete records the 4 warm-up sets and the work set', () => {
    it('Then levels, windows, volume, records and the load of the next workout count only the work set', async () => {
      const withWarmups = await givenWorkoutOfSupino(4)
      const workSetOnly = await givenWorkoutOfSupino(0)

      expect(await countsOf(withWarmups.app)).toEqual(await countsOf(workSetOnly.app))
    })
  })
})
