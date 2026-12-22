import 'fake-indexeddb/auto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { countOfThisWeek, weekStartOf } from '@/features/workout/week'
import type { WeekWindows } from '@/features/workout/weekly-windows.types'
import { clearCachedWeekWindows, weekWindowsResource } from './weekly-windows-cache'

const WEDNESDAY_MS = new Date(2026, 10, 25, 15, 30).getTime()
const NEXT_MONDAY_MS = new Date(2026, 10, 30, 8, 0).getTime()

const weekOf = (nowMs: number, windowsUsed: number): WeekWindows => {
  const fromMs = weekStartOf(nowMs)
  return {
    now: new Date(nowMs).toISOString(),
    from: new Date(fromMs).toISOString(),
    to: new Date(fromMs + 7 * 24 * 60 * 60 * 1000).toISOString(),
    weeklyGoal: 6,
    windowsUsed,
    windowsMissed: 1,
    windowsOpen: 2,
    usedPercent: 80,
  }
}

function answers(status: number, body: unknown = {}) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function failsByNetwork() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }),
  )
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(WEDNESDAY_MS)
  await clearCachedWeekWindows()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Given the workout of the day opened on Wednesday', () => {
  describe('When the copy of the week asks the API', () => {
    it('Then should ask GET /api/windows/week from Monday at 00:00 of the device', async () => {
      const fetchMock = answers(200, weekOf(WEDNESDAY_MS, 4))

      await weekWindowsResource.refresh()

      expect(fetchMock).toHaveBeenCalledWith(
        `/api/windows/week?from=${encodeURIComponent(new Date(weekStartOf(WEDNESDAY_MS)).toISOString())}`,
        { credentials: 'same-origin' },
      )
    })
  })
})

describe('Given a copy of this week from a previous 200', () => {
  describe('When the next week comes without signal', () => {
    it('Then the copy should not count for the new week', async () => {
      answers(200, weekOf(WEDNESDAY_MS, 4))
      await weekWindowsResource.refresh()
      failsByNetwork()
      vi.setSystemTime(NEXT_MONDAY_MS)

      await weekWindowsResource.refresh({ force: true })

      expect(countOfThisWeek(await weekWindowsResource.read(), NEXT_MONDAY_MS)).toBeNull()
    })
  })

  describe('When GET /api/windows/week answers 200 with a newer count', () => {
    it('Then the copy should hold the newer count from then on', async () => {
      answers(200, weekOf(WEDNESDAY_MS, 4))
      await weekWindowsResource.refresh()
      answers(200, weekOf(WEDNESDAY_MS, 5))
      await weekWindowsResource.refresh({ force: true })

      expect(await weekWindowsResource.read()).toMatchObject({ windowsUsed: 5 })
    })
  })

  describe('When GET /api/windows/week answers 401', () => {
    it('Then the copy should be gone', async () => {
      answers(200, weekOf(WEDNESDAY_MS, 4))
      await weekWindowsResource.refresh()
      answers(401, { code: 'unauthenticated' })

      const result = await weekWindowsResource.refresh({ force: true })

      expect({ result, copy: await weekWindowsResource.read() }).toEqual({
        result: { status: 'unauthenticated' },
        copy: null,
      })
    })
  })
})
