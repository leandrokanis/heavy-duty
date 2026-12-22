import { DatabaseSync } from 'node:sqlite'
import { expect } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { API_DATABASE_PATH } from './api-server.js'
import { callMcpTool } from './catalog-api.js'
import { letterOf, programIdOf, test } from './program-fixtures.js'
import { toExerciseSlug, toLoadG } from './program-helpers.js'

const { Given, Then } = createBdd(test)

// "7" is 70 tenths and "9,5" is 95 (ADR-043).
function toRpeTenths(rpe: string): number {
  return Math.round(Number(rpe.replace(',', '.')) * 10)
}

// "82,5%" is 825 permille.
function toPermille(percent: string): number {
  return Math.round(Number(percent.replace('%', '').replace(',', '.')) * 10)
}

type ToolResult = { result?: { structuredContent?: unknown; isError?: boolean } }

async function expectToolApplied(response: { json: () => Promise<unknown> }) {
  const body = (await response.json()) as ToolResult
  expect(body.result?.isError).toBeFalsy()
  return body.result?.structuredContent
}

async function setEffort(
  request: Parameters<typeof callMcpTool>[0],
  program: Parameters<typeof programIdOf>[0],
  name: string,
  effort: Record<string, number>,
) {
  const response = await callMcpTool(request, 'update_planned_exercise', {
    programId: programIdOf(program),
    letter: letterOf(program),
    exerciseSlug: await toExerciseSlug(request, name),
    ...effort,
  })
  await expectToolApplied(response)
}

Given(
  'the planner sets through Claude RPE {string} and the range {string} to {string} on {string}',
  async ({ request, program }, rpe: string, min: string, max: string, name: string) => {
    await setEffort(request, program, name, {
      targetRpeTenths: toRpeTenths(rpe),
      oneRepMaxMinPermille: toPermille(min),
      oneRepMaxMaxPermille: toPermille(max),
    })
  },
)

Given(
  'the planner sets through Claude RPE {string} on {string}',
  async ({ request, program }, rpe: string, name: string) => {
    await setEffort(request, program, name, { targetRpeTenths: toRpeTenths(rpe) })
  },
)

Given(
  'the planner informs through Claude the one rep max of {string} as {string}',
  async ({ request }, name: string, load: string) => {
    const response = await callMcpTool(request, 'set_one_rep_max', {
      exerciseSlug: await toExerciseSlug(request, name),
      oneRepMaxG: toLoadG(load),
    })
    expect(await expectToolApplied(response)).toMatchObject({ source: 'informed' })
  },
)

Then('the set should show {string}', async ({ page }, text: string) => {
  await expect(page.getByText(text, { exact: true })).toBeVisible()
})

// The RPE wheel starts at the target RPE, with the target beside it (DC-14).
Then('the set should show the target RPE {string}', async ({ page }, rpe: string) => {
  await expect(page.getByRole('spinbutton', { name: 'RPE' })).toHaveAttribute(
    'aria-valuetext',
    `RPE ${rpe}`,
  )
  await expect(page.getByText(`alvo ${rpe}`, { exact: true })).toBeVisible()
})

Then(
  'get_program should show RPE {string} and the range {string} to {string} on {string}',
  async ({ request, program }, rpe: string, min: string, max: string, name: string) => {
    const response = await callMcpTool(request, 'get_program', { programId: programIdOf(program) })
    const fetched = (await expectToolApplied(response)) as {
      days: { letter: string; exercises: { exercise: { name: string } }[] }[]
    }
    const planned = fetched.days
      .find((day) => day.letter === letterOf(program))
      ?.exercises.find((exercise) => exercise.exercise.name === name)
    expect(planned).toMatchObject({
      targetRpeTenths: toRpeTenths(rpe),
      oneRepMaxMinPermille: toPermille(min),
      oneRepMaxMaxPermille: toPermille(max),
    })
  },
)

type FrozenPlan = { plannedLoadG: number | null; targetRpeTenths: number | null }

function readFrozenPlans(exerciseName: string): FrozenPlan[] {
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    return db
      .prepare(
        `SELECT s.planned_load_g AS plannedLoadG, s.target_rpe_tenths AS targetRpeTenths
           FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
          WHERE e.name = ? ORDER BY s.performed_at`,
      )
      .all(exerciseName) as FrozenPlan[]
  } finally {
    db.close()
  }
}

Then(
  'the set of {string} should keep the planned load of {string} and RPE {string}',
  // biome-ignore lint/correctness/noEmptyPattern: playwright-bdd requires a destructured first argument.
  async ({}, name: string, load: string, rpe: string) => {
    await expect
      .poll(() => readFrozenPlans(name))
      .toEqual([{ plannedLoadG: toLoadG(load), targetRpeTenths: toRpeTenths(rpe) }])
  },
)
