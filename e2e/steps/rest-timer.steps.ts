import { expect, type Page } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { test, workoutIdOf } from './program-fixtures.js'
import { settledBox } from './touch-target.js'
import { readWorkoutSets } from './workout-fixtures.js'
import { expectWheel } from './workout-helpers.js'

const { Given, When, Then } = createBdd(test)

function valueTextOf(page: Page, name: string) {
  return page.getByRole('progressbar', { name })
}

When('the clock reaches {string}', async ({ page }, instant: string) => {
  await page.clock.setFixedTime(new Date(instant))
})

// The skip records nothing, so unlike the tap step it waits for the screen, not for a send.
When(
  'the athlete skips the rest with {string} at {string}',
  async ({ page }, name: string, tappedAt: string) => {
    const timer = page.getByRole('timer', { name: 'Descanso' })
    await expect(timer).toBeVisible()
    await page.clock.setFixedTime(new Date(tappedAt))
    await page.getByRole('button', { name }).click()
    await expect(timer).toHaveCount(0)
  },
)

Then(
  'the screen should show {string} with {string} kg, {string} rep and set {string}',
  async ({ page }, name: string, load: string, target: string, sets: string) => {
    await expect(page.getByRole('timer', { name: 'Descanso' })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(name)
    await expectWheel(page, 'Carga', load)
    await expectWheel(page, 'Repetições', target)
    await expect(valueTextOf(page, 'Séries')).toHaveAttribute('aria-valuetext', sets)
  },
)

Then('the exercises should show {string}', async ({ page }, exercises: string) => {
  await expect(valueTextOf(page, 'Exercícios')).toHaveAttribute('aria-valuetext', exercises)
})

Then('the workout should hold the set numbers {string}', async ({ program }, numbers: string) => {
  const expected = numbers.split(',').map((number) => Number(number.trim()))
  await expect
    .poll(() => readWorkoutSets(workoutIdOf(program)).map(({ setNumber }) => setNumber))
    .toEqual(expected)
})

Then(
  'the screen should show the heading {string} with no rest and no dialog',
  async ({ page }, heading: string) => {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
    expect({
      rest: await page.getByRole('timer', { name: 'Descanso' }).count(),
      next: await page.getByRole('button', { name: 'Próximo' }).count(),
      dialogs: await page.getByRole('dialog').count(),
      alertDialogs: await page.getByRole('alertdialog').count(),
    }).toEqual({ rest: 0, next: 0, dialogs: 0, alertDialogs: 0 })
  },
)

// The ring and the timer share a parent, which holds the tone of the last 3 seconds.
function restRing(page: Page) {
  return page.getByRole('timer', { name: 'Descanso' }).locator('xpath=..')
}

Then('the ring of the rest should be in the warning tone', async ({ page }) => {
  await expect(restRing(page)).toHaveAttribute('data-tone', 'warning')
})

Then('the ring of the rest should be in the default tone', async ({ page }) => {
  await expect(restRing(page)).not.toHaveAttribute('data-tone')
})

Then('the rest should offer the switch {string} pressed', async ({ page }, name: string) => {
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
  await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
})

Given('the athlete uses a {int} px wide screen', async ({ page }, widthPx: number) => {
  await page.setViewportSize({ width: widthPx, height: 700 })
})

// The switch starts the row of the sequence control, at the left margin, with a workout target,
// and the row fits the screen (D111).
Then(
  'the switch {string} should be pressed at the top left of the screen',
  async ({ page }, name: string) => {
    const sound = page.getByRole('button', { name })
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    const box = await settledBox(sound)
    const layout = await sound.evaluate((element) => {
      const screen = element.closest('main')
      const sequence = document.querySelector('[aria-label^="Sequência do treino"]')
      if (!screen || !sequence) throw new Error('The workout screen is not open')
      const screenLeft =
        screen.getBoundingClientRect().left +
        Number.parseFloat(getComputedStyle(screen).paddingLeft)
      const box = element.getBoundingClientRect()
      const sequenceBox = sequence.getBoundingClientRect()
      return {
        atLeftMargin: Math.round(box.left - screenLeft) === 0,
        sameRowAsSequence:
          Math.round(box.top + box.height / 2) ===
          Math.round(sequenceBox.top + sequenceBox.height / 2),
        leftOfSequence: box.right <= sequenceBox.left,
        fitsScreen: document.documentElement.scrollWidth <= window.innerWidth,
      }
    })

    expect({
      ...layout,
      workoutTarget: (box?.width ?? 0) >= 56 && (box?.height ?? 0) >= 56,
    }).toEqual({
      atLeftMargin: true,
      sameRowAsSequence: true,
      leftOfSequence: true,
      fitsScreen: true,
      workoutTarget: true,
    })
  },
)

// The mouse stands in for the finger: the ring listens to pointer events of any kind.
When('the athlete presses and holds the timer of the rest', async ({ page }) => {
  const box = await restRing(page).boundingBox()
  if (box === null) throw new Error('The ring of the rest is not on screen')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(restRing(page)).toHaveAttribute('data-holding', '')
})

When('the athlete releases the timer of the rest', async ({ page }) => {
  await page.mouse.up()
  await expect(restRing(page)).not.toHaveAttribute('data-holding')
})
