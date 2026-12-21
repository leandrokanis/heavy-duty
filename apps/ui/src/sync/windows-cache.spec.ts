import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { todayBody } from '@/features/workout/test-today'
import type { ActivityWindows } from '@/features/workout/windows.types'
import { loadThrough } from './resource-cache'
import { clearCachedToday, todayResource } from './today-cache'
import { clearCachedWindows, windowsResource } from './windows-cache'

const CACHED: ActivityWindows = {
  now: '2026-11-21T12:00:00.000Z',
  groups: [
    {
      muscleGroup: { slug: 'chest', name: 'peito' },
      state: 'open',
      lastTrainedAt: '2026-11-20T10:00:00.000Z',
      opensAt: '2026-11-21T06:00:00.000Z',
      closesAt: '2026-11-23T06:00:00.000Z',
    },
  ],
}
const NEWER: ActivityWindows = { now: '2026-11-22T12:00:00.000Z', groups: [] }

function answers(status: number, body: unknown = {}) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(body), { status })),
  )
}

function failsByNetwork() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    }),
  )
}

async function cachedFromAPreviousOpening() {
  answers(200, CACHED)
  await loadThrough(windowsResource)
}

beforeEach(async () => {
  await clearCachedWindows()
  await clearCachedToday()
})

describe('Given cached windows from a previous 200', () => {
  describe('When GET /api/windows fails by network', () => {
    it('Then the load through the network should return the cached windows', async () => {
      await cachedFromAPreviousOpening()
      failsByNetwork()

      expect(await loadThrough(windowsResource)).toEqual({
        status: 'ok',
        data: CACHED,
        fromCache: true,
      })
    })
  })

  describe('When GET /api/windows answers 200 with newer windows', () => {
    it('Then the load through the network should return them and the cache should hold them from then on', async () => {
      await cachedFromAPreviousOpening()
      answers(200, NEWER)
      const fresh = await loadThrough(windowsResource)
      failsByNetwork()

      expect({ fresh, later: await loadThrough(windowsResource) }).toEqual({
        fresh: { status: 'ok', data: NEWER },
        later: { status: 'ok', data: NEWER, fromCache: true },
      })
    })
  })

  describe('When GET /api/windows answers 401', () => {
    it('Then the load through the network should return unauthenticated and the cache should be gone', async () => {
      await cachedFromAPreviousOpening()
      answers(401, { code: 'unauthenticated' })
      const result = await loadThrough(windowsResource)
      failsByNetwork()

      expect({ result, afterwards: await loadThrough(windowsResource) }).toEqual({
        result: { status: 'unauthenticated' },
        afterwards: { status: 'offline' },
      })
    })
  })
})

describe('Given no cached windows', () => {
  describe('When GET /api/windows fails by network', () => {
    it('Then the load through the network should return offline', async () => {
      failsByNetwork()

      expect(await loadThrough(windowsResource)).toEqual({ status: 'offline' })
    })
  })
})

describe('Given a cached today and cached windows, side by side in programCache', () => {
  describe('When each is read back by network failure', () => {
    it('Then neither copy should replace the other', async () => {
      answers(200, todayBody([]))
      await loadThrough(todayResource)
      await cachedFromAPreviousOpening()
      failsByNetwork()

      expect({
        today: await loadThrough(todayResource),
        windows: await loadThrough(windowsResource),
      }).toEqual({
        today: { status: 'ok', data: todayBody([]), fromCache: true },
        windows: { status: 'ok', data: CACHED, fromCache: true },
      })
    })
  })
})

describe('Given a cached today', () => {
  describe('When GET /api/windows is requested without a cached copy', () => {
    it('Then the load through the network should not return the today copy', async () => {
      answers(200, todayBody([]))
      await loadThrough(todayResource)
      failsByNetwork()

      expect(await loadThrough(windowsResource)).toEqual({ status: 'offline' })
    })
  })
})
