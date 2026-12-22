import { expect } from '@playwright/test'
import { createBdd, type DataTable } from 'playwright-bdd'
import { callMcpTool } from './catalog-api.js'
import { programIdOf, test } from './program-fixtures.js'
import { toExerciseSlug, toLoadG } from './program-helpers.js'
import { recordWorkout } from './workout-fixtures.js'

const { Given, When, Then } = createBdd(test)

const DAY_MS = 86_400_000

type ListedOneRepMax = {
  exerciseName: string
  oneRepMaxG: number
  source: string
  setCount: number
}

const listedByPage = new WeakMap<object, ListedOneRepMax[]>()

// Each row is a workout of one set, the given whole days before the reference.
async function recordSetsBefore(
  request: Parameters<typeof toExerciseSlug>[0],
  program: Parameters<typeof programIdOf>[0],
  name: string,
  referenceMs: number,
  table: DataTable,
) {
  const exerciseSlug = await toExerciseSlug(request, name)
  for (const row of table.hashes()) {
    const performedAt = new Date(referenceMs - Number(row['days before']) * DAY_MS).toISOString()
    const set = {
      exerciseSlug,
      loadG: toLoadG(row.load ?? ''),
      reps: Number(row.reps),
      rpeTenths: Math.round(Number((row.rpe ?? '').replace(',', '.')) * 10),
    }
    recordWorkout(programIdOf(program), 'A', [set], performedAt)
  }
}

Given(
  'the athlete recorded these sets of {string} before {string}:',
  async ({ request, program }, name: string, reference: string, table: DataTable) => {
    await recordSetsBefore(request, program, name, Date.parse(reference), table)
  },
)

// The API reads the one rep max at its own clock, so these sets go back from now.
Given(
  'the athlete recorded these sets of {string} in the last days:',
  async ({ request, program }, name: string, table: DataTable) => {
    await recordSetsBefore(request, program, name, Date.now(), table)
  },
)

When(
  'the planner lists the one rep maxes of {string} through Claude',
  async ({ page, request }, name: string) => {
    const response = await callMcpTool(request, 'list_one_rep_maxes', {
      exerciseSlug: await toExerciseSlug(request, name),
    })
    const body = (await response.json()) as {
      result?: { isError?: boolean; structuredContent?: { oneRepMaxes: ListedOneRepMax[] } }
    }
    expect(body.result?.isError).toBeFalsy()
    listedByPage.set(page, body.result?.structuredContent?.oneRepMaxes ?? [])
  },
)

Then(
  'the one rep max of {string} should be {string} from {string} with {int} set',
  async ({ page }, name: string, load: string, source: string, setCount: number) => {
    expect(listedByPage.get(page)).toEqual([
      expect.objectContaining({
        exerciseName: name,
        oneRepMaxG: toLoadG(load),
        source,
        setCount,
      }),
    ])
  },
)
