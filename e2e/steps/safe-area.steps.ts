import { expect, type Page } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { test } from './program-fixtures.js'

const { Given, Then } = createBdd(test)

type Insets = { top: number; bottom: number }

const insetsByPage = new WeakMap<Page, Insets>()

// Room between the safe area and the top row, kept clear of the status bar edge (DESIGN.md 5.1).
const TOP_CLEARANCE_PX = 8
const MARGIN_INLINE_PX = 16

// Playwright cannot emulate env(safe-area-inset-*), so body padding stands in for the insets.
async function simulateInsets(page: Page, insets: Insets) {
  insetsByPage.set(page, insets)
  await page.addInitScript(
    ({ top, bottom }) => {
      const style = document.createElement('style')
      style.textContent = `body { padding-top: ${top}px !important; padding-bottom: ${bottom}px !important; }`
      document.addEventListener('DOMContentLoaded', () => document.head.append(style))
    },
    { top: insets.top, bottom: insets.bottom },
  )
}

async function expectNoScroll(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => {
        const scroller = document.scrollingElement
        return (scroller?.scrollHeight ?? 0) - window.innerHeight
      }),
    )
    .toBeLessThanOrEqual(0)
}

// True when the whole box of the element is on screen and no clipping ancestor cuts it.
async function isInFullView(page: Page, name: string, insets: Insets): Promise<boolean> {
  return page
    .getByRole('spinbutton', { name, exact: true })
    .evaluate((element, { top, bottom }) => {
      const box = element.getBoundingClientRect()
      const inside = (area: { top: number; bottom: number; left: number; right: number }) =>
        box.top >= area.top - 0.5 &&
        box.bottom <= area.bottom + 0.5 &&
        box.left >= area.left - 0.5 &&
        box.right <= area.right + 0.5
      if (
        !inside({ top, bottom: window.innerHeight - bottom, left: 0, right: window.innerWidth })
      ) {
        return false
      }
      for (let node = element.parentElement; node; node = node.parentElement) {
        if (
          getComputedStyle(node).overflowY !== 'visible' &&
          !inside(node.getBoundingClientRect())
        ) {
          return false
        }
      }
      return true
    }, insets)
}

async function expectInFullView(page: Page, names: string[]) {
  const insets = insetsByPage.get(page) ?? { top: 0, bottom: 0 }
  for (const name of names) {
    await expect.poll(() => isInFullView(page, name, insets), { message: name }).toBe(true)
  }
}

Given(
  'the device has safe-area insets of {int} px at the top and {int} px at the bottom',
  async ({ page }, topPx: number, bottomPx: number) => {
    await simulateInsets(page, { top: topPx, bottom: bottomPx })
  },
)

Given(
  'the screen is {int} by {int} px with safe-area insets of {int} px at the top and {int} px at the bottom',
  async ({ page }, width: number, height: number, topPx: number, bottomPx: number) => {
    await page.setViewportSize({ width, height })
    await simulateInsets(page, { top: topPx, bottom: bottomPx })
  },
)

Then('the rest screen should be visible', async ({ page }) => {
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible()
})

Then('the page should not scroll', async ({ page }) => {
  await expectNoScroll(page)
})

Then(
  'the workout screen should fit with {string} at the bottom',
  async ({ page }, name: string) => {
    await expectNoScroll(page)
    const insets = insetsByPage.get(page) ?? { top: 0, bottom: 0 }
    const viewport = page.viewportSize() ?? { width: 0, height: 0 }
    const next = (await page.getByRole('button', { name, exact: true }).boundingBox()) ?? {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    }
    // The row of the bottom: "Próximo" alone, or "Cancelar" beside it on the timer.
    const rowLeft = await page.evaluate((rowTop) => {
      const lefts = [...document.querySelectorAll('main button')]
        .map((button) => button.getBoundingClientRect())
        .filter((box) => Math.abs(box.top - rowTop) < 1 && box.width > 0)
        .map((box) => box.left)
      return Math.min(...lefts)
    }, next.y)
    const sound = (await page.getByRole('button', { name: 'Som' }).boundingBox()) ?? { y: 0 }

    expect({
      bottomInView: next.y + next.height <= viewport.height - insets.bottom + 0.5,
      nearTheBottom: viewport.height - insets.bottom - (next.y + next.height) <= 40,
      left: Math.round(rowLeft),
      right: Math.round(next.x + next.width),
      topClear: sound.y >= insets.top + TOP_CLEARANCE_PX - 0.5,
    }).toEqual({
      bottomInView: true,
      nearTheBottom: true,
      left: MARGIN_INLINE_PX,
      right: viewport.width - MARGIN_INLINE_PX,
      topClear: true,
    })
  },
)

Then('the load and the reps should be in full view', async ({ page }) => {
  await expectInFullView(page, ['Carga', 'Repetições'])
})

Then('the load, the reps and the RPE should be in full view', async ({ page }) => {
  await expectInFullView(page, ['Carga', 'Repetições', 'RPE'])
})

Then('the load, the time and the RPE should be in full view', async ({ page }) => {
  await expectInFullView(page, ['Carga', 'Tempo', 'RPE'])
})

// The band takes env(safe-area-inset-top), which Playwright leaves at 0: its place and color count.
Then('the status bar should sit on a solid band of the page background', async ({ page }) => {
  const band = await page.evaluate(() => {
    const element = [...document.querySelectorAll('body > [aria-hidden="true"]')].find(
      (child) => getComputedStyle(child).position === 'fixed',
    )
    if (!element) return null
    const style = getComputedStyle(element)
    return {
      position: style.position,
      top: element.getBoundingClientRect().top,
      fullWidth: element.getBoundingClientRect().width === window.innerWidth,
      background: style.backgroundColor === getComputedStyle(document.body).backgroundColor,
    }
  })

  expect(band).toEqual({ position: 'fixed', top: 0, fullWidth: true, background: true })
})
