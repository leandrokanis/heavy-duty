import { expect, type Page } from '@playwright/test'
import { createBdd, type DataTable } from 'playwright-bdd'
import { postPlannedExercise } from './catalog-api.js'
import { programIdOf, test } from './program-fixtures.js'
import { addDay, toExerciseSlug, toLoadG, toTarget } from './program-helpers.js'
import { settledBox } from './touch-target.js'

const { Given, When, Then } = createBdd(test)

const MIN_TOUCH_PX = 44

function overallLevel(page: Page) {
  return page.getByRole('region', { name: 'Faixa de jogo' }).getByRole('img', {
    name: /^Nível geral/,
  })
}

Given(
  'the program also has the day {string}:',
  async ({ request, program }, letter: string, table: DataTable) => {
    expect((await addDay(request, program, letter)).status()).toBe(201)
    for (const row of table.hashes()) {
      const { targetReps, targetSeconds } = toTarget(row.target ?? '')
      const response = await postPlannedExercise(request, programIdOf(program), letter, {
        exerciseSlug: await toExerciseSlug(request, row.exercise ?? ''),
        sets: Number(row.sets),
        ...(targetReps === null ? { targetSeconds } : { targetReps }),
        loadG: toLoadG(row.load ?? ''),
        restSeconds: Number(row.rest),
      })
      expect(response.status()).toBe(201)
    }
  },
)

When('the athlete taps the overall level', async ({ page }) => {
  await overallLevel(page).click()
})

Then(
  'the overall level should show only the medal of level {int}',
  async ({ page }, level: number) => {
    const item = overallLevel(page)
    await expect(item).toHaveAccessibleName(`Nível geral ${level} de 20`)
    await expect(item).toHaveText(`${level}nível geral`)
    await expect(item.locator('[data-tier]')).toHaveText(String(level))
  },
)

Then('no sheet and no line should show', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Faixa de jogo' }).getByRole('button')).toHaveCount(
    0,
  )
  await expect(page.getByRole('region', { name: 'Faixa de jogo' }).getByRole('status')).toHaveCount(
    0,
  )
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

Then('the overall level should fit the screen with no horizontal overflow', async ({ page }) => {
  const box = await settledBox(overallLevel(page))
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )

  expect({
    tall: (box?.height ?? 0) >= MIN_TOUCH_PX,
    wide: (box?.width ?? 0) >= MIN_TOUCH_PX,
    overflow,
  }).toEqual({ tall: true, wide: true, overflow: 0 })
})
