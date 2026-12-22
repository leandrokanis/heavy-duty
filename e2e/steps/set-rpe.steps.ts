import { DatabaseSync } from 'node:sqlite'
import { expect, type Page } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { API_DATABASE_PATH } from './api-server.js'
import { callMcpTool } from './catalog-api.js'
import { letterOf, programIdOf, test } from './program-fixtures.js'

const { When, Then } = createBdd(test)

// "8" is 80 tenths and "9,5" is 95 (DC-01).
function toRpeTenths(rpe: string): number {
  return Math.round(Number(rpe.replace(',', '.')) * 10)
}

async function raiseRpe(scope: Page | ReturnType<Page['getByRole']>, steps: number) {
  for (let step = 0; step < steps; step += 1) {
    await scope.getByRole('button', { name: 'Aumentar RPE', exact: true }).click()
  }
}

When('the athlete raises the RPE by {int} steps', async ({ page }, steps: number) => {
  await raiseRpe(page, steps)
})

When(
  'the athlete raises the RPE by {int} steps in the correction of the last set',
  async ({ page }, steps: number) => {
    await page.getByRole('button', { name: /^Corrigir última série/ }).click()
    const dialog = page.getByRole('dialog', { name: 'Corrigir última série' })
    await expect(dialog).toBeVisible()
    await raiseRpe(dialog, steps)
    await dialog.getByRole('button', { name: 'Salvar' }).click()
    await expect(dialog).toHaveCount(0)
  },
)

// The finished workout leaves the device before the screen goes back to the workout of the day,
// so a navigation right after the tap would bring the finished workout back.
When('the athlete closes the finished workout', async ({ page }) => {
  await page.getByRole('button', { name: 'Fechar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Treino concluído' })).toHaveCount(0)
})

type StoredSet = { rpeTenths: number | null; targetRpeTenths: number | null; performedAt: string }

function readStoredSet(exerciseName: string, setNumber: number): StoredSet | undefined {
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    return db
      .prepare(
        `SELECT s.rpe_tenths AS rpeTenths, s.target_rpe_tenths AS targetRpeTenths,
                s.performed_at AS performedAt
           FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
          WHERE e.name = ? AND s.set_number = ?`,
      )
      .get(exerciseName, setNumber) as StoredSet | undefined
  } finally {
    db.close()
  }
}

Then(
  'the set {int} of {string} should hold RPE {string} with the target RPE {string}',
  // biome-ignore lint/correctness/noEmptyPattern: playwright-bdd requires a destructured first argument.
  async ({}, setNumber: number, name: string, rpe: string, target: string) => {
    await expect
      .poll(() => {
        const stored = readStoredSet(name, setNumber)
        return stored && { rpeTenths: stored.rpeTenths, targetRpeTenths: stored.targetRpeTenths }
      })
      .toEqual({ rpeTenths: toRpeTenths(rpe), targetRpeTenths: toRpeTenths(target) })
  },
)

Then(
  'the set {int} of {string} should keep the instant {string}',
  // biome-ignore lint/correctness/noEmptyPattern: playwright-bdd requires a destructured first argument.
  async ({}, setNumber: number, name: string, performedAt: string) => {
    expect(readStoredSet(name, setNumber)?.performedAt).toBe(performedAt)
  },
)

Then(
  'get_program should show RPE {string} on {string}',
  async ({ request, program }, rpe: string, name: string) => {
    const response = await callMcpTool(request, 'get_program', { programId: programIdOf(program) })
    const fetched = ((await response.json()) as { result?: { structuredContent?: unknown } }).result
      ?.structuredContent as {
      days: {
        letter: string
        exercises: { exercise: { name: string }; targetRpeTenths: number }[]
      }[]
    }
    const planned = fetched.days
      .find((day) => day.letter === letterOf(program))
      ?.exercises.find((exercise) => exercise.exercise.name === name)
    expect(planned?.targetRpeTenths).toBe(toRpeTenths(rpe))
  },
)

type ListedWorkouts = {
  workouts: {
    exercises: {
      exercise: { name: string }
      sets: { rpeTenths: number | null; targetRpeTenths: number | null }[]
    }[]
  }[]
}

Then(
  'list_workouts should show the sets of {string} with RPE {string} and {string} against the target RPE {string}',
  async ({ request }, name: string, first: string, second: string, target: string) => {
    const listed = async () => {
      const response = await callMcpTool(request, 'list_workouts', {
        from: '2026-11-21T00:00:00.000Z',
        to: '2026-11-22T00:00:00.000Z',
      })
      const content = ((await response.json()) as { result?: { structuredContent?: unknown } })
        .result?.structuredContent as ListedWorkouts
      return content.workouts
        .flatMap((workout) => workout.exercises)
        .filter((entry) => entry.exercise.name === name)
        .flatMap((entry) =>
          entry.sets.map(({ rpeTenths, targetRpeTenths }) => [rpeTenths, targetRpeTenths]),
        )
    }
    await expect.poll(listed).toEqual([
      [toRpeTenths(first), toRpeTenths(target)],
      [toRpeTenths(second), toRpeTenths(target)],
    ])
  },
)
