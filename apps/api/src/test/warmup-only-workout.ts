import { createProgramTestApp, type ProgramTestApp } from './programs.js'

type App = ProgramTestApp['app']

export const WORKED_WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
export const WARMUP_ONLY_WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000602'

function sendJson(app: App, method: string, path: string, body: unknown) {
  return app.request(path, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

type TodayRefs = {
  days: { exercises: { plannedExerciseId: string; exercise: { id: string } }[] }[]
}

// Two workouts of letter 'A' through the routes: one with a work set of supino-reto on
// 2026-11-20 and one, on 2026-11-21, with only a warm-up set (ADR-044).
export async function givenWorkedAndWarmupOnlyWorkouts(): Promise<ProgramTestApp> {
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
    warmupSets: 1,
  })
  const today = (await (await app.request('/api/today')).json()) as TodayRefs
  const planned = today.days[0]?.exercises[0]
  if (!planned) throw new Error('Missing supino-reto in the fixture')
  const refs = { plannedExerciseId: planned.plannedExerciseId, exerciseId: planned.exercise.id }
  await sendJson(app, 'POST', `/api/workouts/${WORKED_WORKOUT_ID}/sets`, {
    id: '0193a1b2-0000-7000-8000-000000000501',
    workout: { programId, letter: 'A', startedAt: '2026-11-20T09:00:00.000Z' },
    ...refs,
    setNumber: 1,
    loadG: 40000,
    reps: 5,
    performedAt: '2026-11-20T09:05:00.000Z',
  })
  await sendJson(app, 'POST', `/api/workouts/${WARMUP_ONLY_WORKOUT_ID}/warmup-sets`, {
    id: '0193a1b2-0000-7000-8000-000000000701',
    workout: { programId, letter: 'A', startedAt: '2026-11-21T09:00:00.000Z' },
    ...refs,
    warmupNumber: 1,
    loadG: 20000,
    reps: 10,
    performedAt: '2026-11-21T09:02:00.000Z',
  })
  return testApp
}
