import { type BrowserContext, expect, type Page } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { test } from './program-fixtures.js'

const { Given, When, Then } = createBdd(test)

type Screen = 'today' | 'map' | 'period' | 'history'

// Far shorter than the delay of the server, so only data from the phone can meet it.
const AT_ONCE_MS = 3_000
const LOCAL_DB_NAME = 'heavy-duty'
const COPIES_STORE = 'programCache'

const PATHS: Record<Screen, string> = {
  today: '/',
  map: '/mapa',
  period: '/periodo',
  history: '/historico',
}

function dataOf(page: Page, screen: Screen) {
  if (screen === 'today') return page.getByRole('button', { name: /^A(\s|$)/ })
  if (screen === 'map') {
    return page.getByRole('list', { name: 'Grupos musculares' }).getByRole('button').first()
  }
  if (screen === 'period') return page.getByRole('list', { name: 'Níveis' })
  return page.getByRole('list', { name: 'Treinos' }).getByRole('link').first()
}

async function expectShown(page: Page, screen: Screen, timeout?: number): Promise<void> {
  await expect(dataOf(page, screen)).toBeVisible({ timeout })
  await expect(page.getByRole('main')).not.toHaveAttribute('aria-busy', 'true', { timeout })
}

async function goThroughTheScreens(page: Page, timeout?: number): Promise<void> {
  await page.getByRole('link', { name: 'Mapa' }).click()
  await expectShown(page, 'map', timeout)
  await page.getByRole('link', { name: 'Período' }).click()
  await expectShown(page, 'period', timeout)
  await page.getByRole('link', { name: 'Treino' }).click()
  await expectShown(page, 'today', timeout)
  await page.getByRole('link', { name: 'Histórico' }).click()
  await expectShown(page, 'history', timeout)
  await page.getByRole('link', { name: 'Voltar ao treino do dia' }).click()
  await expectShown(page, 'today', timeout)
}

// Every answer of the API comes late, as on a bad connection; the pages and their code do not.
async function delayTheApi(context: BrowserContext, delayMs: number): Promise<void> {
  await context.route('**/api/**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
    await route.continue().catch(() => undefined)
  })
}

Given('the athlete opened the workout of the day', async ({ page }) => {
  await page.goto('/')
  await expectShown(page, 'today')
})

Given('the athlete saw the body map and went back to the workout of the day', async ({ page }) => {
  await page.goto('/')
  await expectShown(page, 'today')
  await page.getByRole('link', { name: 'Mapa' }).click()
  await expectShown(page, 'map')
  await page.getByRole('link', { name: 'Treino' }).click()
  await expectShown(page, 'today')
})

Given(
  'the athlete saw the workout of the day, the body map, the period and the history',
  async ({ page }) => {
    if (!page.url().endsWith('/')) await page.goto('/')
    await expectShown(page, 'today')
    await goThroughTheScreens(page)
  },
)

Given('the server takes {int} seconds to answer', async ({ context }, seconds: number) => {
  await delayTheApi(context, seconds * 1000)
})

When('the athlete goes through the screens again', async ({ page }) => {
  await goThroughTheScreens(page, AT_ONCE_MS)
})

When('the athlete opens the app again on each screen', async ({ page }) => {
  for (const screen of ['today', 'map', 'period', 'history'] as const) {
    await page.goto(PATHS[screen])
    await expectShown(page, screen, AT_ONCE_MS)
  }
})

Then('each screen should have shown its data at once, without loading', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Sem conexão' })).toHaveCount(0)
})

Then('the body map should show its data at once, without loading', async ({ page }) => {
  await expectShown(page, 'map', AT_ONCE_MS)
})

Then('the history should show its data at once, without loading', async ({ page }) => {
  await expectShown(page, 'history', AT_ONCE_MS)
})

Then('the history should show the loading until the server answers', async ({ page }) => {
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true')
  await expectShown(page, 'history')
})

Given('the session of the athlete expired', async ({ context }) => {
  await context.clearCookies()
})

When('the app comes back to the foreground', async ({ page }) => {
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
})

Then('the app should show the sign-in screen', async ({ page }) => {
  await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
})

Then('the phone should keep no copy of the screens', async ({ page }) => {
  const countCopies = () =>
    page.evaluate(
      ([name, store]) =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open(name)
          open.onerror = () => reject(open.error)
          open.onsuccess = () => {
            const count = open.result.transaction(store).objectStore(store).count()
            count.onsuccess = () => resolve(count.result)
            count.onerror = () => reject(count.error)
          }
        }),
      [LOCAL_DB_NAME, COPIES_STORE] as const,
    )
  await expect.poll(countCopies).toBe(0)
})
