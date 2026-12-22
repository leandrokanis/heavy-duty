import { describe, expect, it } from 'vitest'
import { addExercise } from '../../modules/catalog/exercise.service.js'
import { addMuscle } from '../../modules/catalog/muscle.service.js'
import { addProgramDay, createProgram } from '../../modules/programs/program.service.js'
import { createProgramTestApp } from '../../test/programs.js'
import { recordWorkout } from '../../test/workouts.js'

type ToolCallResult = {
  content?: { type: string; text: string }[]
  structuredContent?: Record<string, unknown>
  isError?: boolean
}

async function callTool(
  app: ReturnType<typeof createProgramTestApp>['app'],
  name: string,
  args: Record<string, unknown>,
): Promise<ToolCallResult | undefined> {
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
  return ((await response.json()) as { result?: ToolCallResult }).result
}

function errorCodeOf(result: ToolCallResult | undefined) {
  return {
    isError: result?.isError,
    code: (JSON.parse(result?.content?.[0]?.text ?? 'null') as { code?: string } | null)?.code,
  }
}

// Agachamento livre is a reps exercise with no set yet; prancha is timed.
function givenCatalogWithSquat() {
  const testApp = createProgramTestApp()
  addMuscle(testApp.db, { name: 'vasto lateral', muscleGroupSlug: 'quadriceps' })
  addExercise(testApp.db, {
    name: 'Agachamento livre',
    kind: 'reps',
    primaryMuscleSlugs: ['vasto-lateral'],
  })
  return testApp
}

describe('Given agachamento-livre with no work set', () => {
  describe('When set_one_rep_max informs 140 kg', () => {
    it('Then the informed one rep max is the one in use', async () => {
      const { app } = givenCatalogWithSquat()

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG: 140000,
      })

      expect(result?.structuredContent).toEqual({
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG: 140000,
        source: 'informed',
        informedOneRepMaxG: 140000,
        informedAt: '2026-11-21T10:00:00.000Z',
      })
    })
  })

  describe('When set_one_rep_max informs 140 kg and then 150 kg', () => {
    it('Then the new value replaces the old one', async () => {
      const { app, clock } = givenCatalogWithSquat()
      await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG: 140000,
      })
      clock.advance(60_000)

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG: 150000,
      })

      expect(result?.structuredContent).toMatchObject({
        oneRepMaxG: 150000,
        informedAt: '2026-11-21T10:01:00.000Z',
      })
    })
  })

  describe.each([
    ['zero', 0],
    ['a negative value', -1000],
    ['a fraction', 140000.5],
  ])('When set_one_rep_max informs %s', (_name, oneRepMaxG) => {
    it('Then the tool answers with one_rep_max_invalid', async () => {
      const { app } = givenCatalogWithSquat()

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG,
      })

      expect(errorCodeOf(result)).toEqual({ isError: true, code: 'one_rep_max_invalid' })
    })
  })

  describe('When set_one_rep_max informs prancha, a timed exercise', () => {
    it('Then the tool answers with one_rep_max_reps_only', async () => {
      const { app } = givenCatalogWithSquat()

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'prancha',
        oneRepMaxG: 50000,
      })

      expect(errorCodeOf(result)).toEqual({ isError: true, code: 'one_rep_max_reps_only' })
    })
  })

  describe('When set_one_rep_max informs an exercise not in the catalog', () => {
    it('Then the tool answers with exercise_not_found', async () => {
      const { app } = givenCatalogWithSquat()

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'levantamento-terra',
        oneRepMaxG: 180000,
      })

      expect(errorCodeOf(result)).toEqual({ isError: true, code: 'exercise_not_found' })
    })
  })
})

describe('Given agachamento-livre with a work set in the history', () => {
  describe('When set_one_rep_max informs 140 kg', () => {
    it('Then the value is stored but the sets are the source in use', async () => {
      const { app, db, clock } = givenCatalogWithSquat()
      const program = createProgram(db, { name: 'Programa 1', goal: 'strength' }, clock.now())
      addProgramDay(db, program.id, { letter: 'A' }, clock.now())
      recordWorkout(
        db,
        {
          programId: program.id,
          letter: 'A',
          startedAt: '2026-11-20T18:30:00.000Z',
          sets: [{ exerciseSlug: 'agachamento-livre', loadG: 100000, reps: 5 }],
        },
        clock.now(),
      )

      const result = await callTool(app, 'set_one_rep_max', {
        exerciseSlug: 'agachamento-livre',
        oneRepMaxG: 140000,
      })

      expect(result?.structuredContent).toMatchObject({
        source: 'sets',
        informedOneRepMaxG: 140000,
      })
    })
  })
})
