import { DatabaseSync } from 'node:sqlite'
import { expect, type Page } from '@playwright/test'
import { createBdd, type DataTable } from 'playwright-bdd'
import { API_DATABASE_PATH } from './api-server.js'
import { callMcpTool } from './catalog-api.js'
import { letterOf, programIdOf, test } from './program-fixtures.js'
import { toExerciseSlug, toLoadG } from './program-helpers.js'

const { Given, When, Then } = createBdd(test)

const WARMUP_PATH = /^\/api\/workouts\/[^/]+\/warmup-sets$/
const WARMUP_LABEL = /^Aquecimento (\d+) de (\d+)$/
const LOAD_STEP_G = 2500
const BETWEEN_WARMUPS_MS = 30_000

type ToolResult = { result?: { structuredContent?: unknown; isError?: boolean } }

async function structuredOf(response: { json: () => Promise<unknown> }) {
  const body = (await response.json()) as ToolResult
  expect(body.result?.isError).toBeFalsy()
  return body.result?.structuredContent
}

// Taps "Próximo" on the warm-up set on screen and waits for the API to record it.
async function recordWarmup(page: Page, tappedAt: Date) {
  await page.clock.setFixedTime(tappedAt)
  const sent = page.waitForResponse(
    (response) =>
      response.request().method() === 'POST' && WARMUP_PATH.test(new URL(response.url()).pathname),
  )
  await page.getByRole('button', { name: 'Próximo' }).click()
  expect((await sent).status()).toBe(201)
}

// A warm-up set with no earlier one starts at 0 kg (FR-003): the arrow keys raise the load.
async function raiseLoadTo(page: Page, loadG: number) {
  const wheel = page.getByRole('spinbutton', { name: 'Carga' })
  await wheel.focus()
  for (let step = 0; step < loadG / LOAD_STEP_G; step += 1) await wheel.press('ArrowUp')
  await expect(wheel).toHaveAttribute('aria-valuenow', String(loadG / 1000))
}

Given(
  'the planner sets through Claude {int} warm-up sets on {string}',
  async ({ request, program }, warmupSets: number, name: string) => {
    const response = await callMcpTool(request, 'update_planned_exercise', {
      programId: programIdOf(program),
      letter: letterOf(program),
      exerciseSlug: await toExerciseSlug(request, name),
      warmupSets,
    })
    await structuredOf(response)
  },
)

When(
  'the athlete records the warm-up sets of {string} with {string} from {string}',
  async ({ page }, name: string, load: string, firstTapAt: string) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    const label = page.getByText(WARMUP_LABEL)
    const total = Number(WARMUP_LABEL.exec((await label.textContent()) ?? '')?.[2])
    for (let warmup = 0; warmup < total; warmup += 1) {
      await expect(label).toHaveText(`Aquecimento ${warmup + 1} de ${total}`)
      await raiseLoadTo(page, toLoadG(load))
      await recordWarmup(page, new Date(Date.parse(firstTapAt) + warmup * BETWEEN_WARMUPS_MS))
    }
    await expect(label).toHaveCount(0)
  },
)

When('the athlete records a warm-up set at {string}', async ({ page }, tappedAt: string) => {
  await recordWarmup(page, new Date(tappedAt))
})

Then('the rest should not run', async ({ page }) => {
  await expect(page.getByRole('timer', { name: 'Descanso' })).toHaveCount(0)
})

Then(
  'the screen should show the work set {int} of {int}',
  async ({ page }, setNumber: number, sets: number) => {
    await expect(page.getByRole('progressbar', { name: 'Séries' })).toHaveAttribute(
      'aria-valuetext',
      `${setNumber} de ${sets}`,
    )
    await expect(page.getByText(WARMUP_LABEL)).toHaveCount(0)
  },
)

Then(
  'get_program should show {int} warm-up sets on {string}',
  async ({ request, program }, warmupSets: number, name: string) => {
    const response = await callMcpTool(request, 'get_program', { programId: programIdOf(program) })
    const fetched = (await structuredOf(response)) as {
      days: { letter: string; exercises: { exercise: { name: string }; warmupSets: number }[] }[]
    }
    const planned = fetched.days
      .find((day) => day.letter === letterOf(program))
      ?.exercises.find((exercise) => exercise.exercise.name === name)
    expect(planned?.warmupSets).toBe(warmupSets)
  },
)

type SetCounts = { warmupSets: number; workSets: number }

function readSetCounts(exerciseName: string): SetCounts {
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    return db
      .prepare(
        `SELECT
           (SELECT count(*) FROM workout_warmup_sets w JOIN exercises e ON e.id = w.exercise_id
             WHERE e.name = ?) AS warmupSets,
           (SELECT count(*) FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
             WHERE e.name = ?) AS workSets`,
      )
      .get(exerciseName, exerciseName) as SetCounts
  } finally {
    db.close()
  }
}

Then(
  'the server should hold {int} warm-up sets and {int} work set of {string}',
  // biome-ignore lint/correctness/noEmptyPattern: playwright-bdd requires a destructured first argument.
  async ({}, warmupSets: number, workSets: number, name: string) => {
    await expect.poll(() => readSetCounts(name)).toEqual({ warmupSets, workSets })
  },
)

Then(
  'the detail should show these warm-up sets of {string}:',
  async ({ page }, exercise: string, table: DataTable) => {
    const items = page
      .getByRole('list', { name: `Aquecimento de ${exercise}` })
      .getByRole('listitem')
    await expect(items).toHaveText(table.hashes().map((row) => new RegExp(`${row.set}$`)))
  },
)
