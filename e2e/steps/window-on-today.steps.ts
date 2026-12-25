import { type BrowserContext, expect, type Page } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { test } from './group-window-fixtures.js'
import { settledBox } from './touch-target.js'

const { Given, When, Then } = createBdd(test)

const NARROW_WIDTH_PX = 320
const MIN_TOUCH_PX = 44
const GROUP_NAMES = /Costas|Bíceps|Lombar|Quadríceps|Peito/

// The card is a button named by its letter first (D115).
function card(page: Page, letter: string) {
  return page.getByRole('button', { name: new RegExp(`^${letter}(\\s|,|$)`) })
}

// Everything the workout of the day reads besides /api/today, which shapes the content above the
// suggested card when it arrives: the game strip, the level and the band of each card.
const GAME_COPIES = /\/api\/(windows|levels|periods|medals)(\/|\?|$)/

async function delayTheGame(context: BrowserContext, delayMs: number): Promise<void> {
  await context.route(GAME_COPIES, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    await route.continue().catch(() => undefined)
  })
}

function letterCards(page: Page) {
  return page.getByRole('main').getByRole('listitem').getByRole('button')
}

Given(
  'the windows, the levels and the period answer {int} second(s) after the workout of the day',
  async ({ context }, seconds: number) => {
    await delayTheGame(context, seconds * 1000)
  },
)

When('the athlete opens the app on a 320 px wide screen', async ({ page }) => {
  await page.setViewportSize({ width: NARROW_WIDTH_PX, height: 700 })
  await page.goto('/')
})

When(
  'the athlete opens the app on a {int} x {int} screen',
  async ({ page }, width: number, height: number) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
  },
)

Then('the cards should show the days {string} in this order', async ({ page }, days: string) => {
  const letters = days.split(',').map((letter) => letter.trim())
  await expect(letterCards(page)).toHaveCount(letters.length)
  const names = await letterCards(page).evaluateAll((cards) =>
    cards.map((button) => button.getAttribute('aria-label')?.charAt(0)),
  )

  expect(names).toEqual(letters)
})

Then('each card should show its level and no muscle group', async ({ page }) => {
  const cards = letterCards(page)
  for (const index of [...Array(await cards.count()).keys()]) {
    await expect(
      cards.nth(index).getByRole('progressbar', { name: /^Nível \d+, \d+% até o nível \d+$/ }),
    ).toBeVisible()
    await expect(cards.nth(index)).not.toHaveText(GROUP_NAMES)
  }
})

Then(
  'the card {string} should show the window {string} with {string}',
  async ({ page }, letter: string, state: string, text: string) => {
    await expect(card(page, letter)).toHaveAttribute(
      'aria-label',
      new RegExp(`, ${state}, ${text.toLowerCase()}(,|$)`),
    )
    await expect(card(page, letter).getByText(text, { exact: true })).toBeVisible()
  },
)

Then('the card {string} should show {string}', async ({ page }, letter: string, text: string) => {
  await expect(card(page, letter).getByText(text, { exact: true })).toBeVisible()
})

Then(
  'the card {string} should show the bar {string}',
  async ({ page }, letter: string, name: string) => {
    await expect(card(page, letter).getByRole('progressbar', { name })).toBeVisible()
  },
)

Then('the card {string} should show no bar', async ({ page }, letter: string) => {
  await expect(card(page, letter)).toBeVisible()
  await expect(card(page, letter).getByRole('progressbar', { name: /^Tempo/ })).toHaveCount(0)
})

Then('the card {string} should show no group level seal', async ({ page }, letter: string) => {
  await expect(card(page, letter)).toBeVisible()
  await expect(card(page, letter).locator('[data-tier], [data-level-bar]')).toHaveCount(0)
})

Then(
  'the day {string} should have a touch area of at least 44 px and no horizontal overflow',
  async ({ page }, letter: string) => {
    const row = card(page, letter)
    await expect(row.getByText('Fecha em 2 dias')).toBeVisible()
    const box = await settledBox(row)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )

    expect({ tall: (box?.height ?? 0) >= MIN_TOUCH_PX, overflow }).toEqual({
      tall: true,
      overflow: 0,
    })
  },
)

// Measured once the whole screen arrived: the game strip, the levels and every other copy.
Then(
  'the page should have scrolled to show the card {string} whole above the tab bar',
  async ({ page }, letter: string) => {
    const suggested = card(page, letter)
    await expect(page.getByRole('region', { name: 'Faixa de jogo' })).toBeVisible()
    await expect(suggested.getByRole('progressbar', { name: /^Nível / })).toBeVisible()
    await page.waitForLoadState('networkidle')
    const tabBar = page.getByRole('navigation', { name: 'Seções' })

    await expect
      .poll(async () => {
        const box = await settledBox(suggested)
        const bar = await settledBox(tabBar)
        return {
          scrolled: (await page.evaluate(() => window.scrollY)) > 0,
          belowTop: (box?.y ?? -1) >= 0,
          aboveTabBar: (box?.y ?? 0) + (box?.height ?? 0) <= (bar?.y ?? 0),
        }
      })
      .toEqual({ scrolled: true, belowTop: true, aboveTabBar: true })
  },
)
