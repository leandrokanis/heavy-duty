import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SUPINO_RETO, todayBody, todayDay } from '@/features/workout/test-today'
import type { Today } from '@/features/workout/today.types'
import { createResource, type FetchResult } from './resource-cache'
import type { ProgramCacheRow } from './sync.types'

const CACHED = todayBody()
const NEWER = todayBody([todayDay('B', 'Inferior', [SUPINO_RETO])], 'B')

type Clock = { nowMs: number }

function todayResource(
  fetchToday: () => Promise<FetchResult<Today>>,
  clock: Clock = { nowMs: 0 },
  timeoutMs?: number,
) {
  return resourceAt('today', fetchToday, clock, timeoutMs)
}

// Any row of the table serves a test; the resource stores the data as is.
function resourceAt(
  key: ProgramCacheRow['key'],
  fetchToday: () => Promise<FetchResult<Today>>,
  clock: Clock = { nowMs: 0 },
  timeoutMs?: number,
) {
  return createResource<Today>({
    key,
    fetch: fetchToday,
    toRow: (today, savedAtMs) => ({ key, savedAtMs, today }) as unknown as ProgramCacheRow,
    fromRow: (row) => (row as unknown as { today: Today }).today,
    now: () => clock.nowMs,
    timeoutMs,
  })
}

function answering(...results: FetchResult<Today>[]) {
  const fetchToday = vi.fn<() => Promise<FetchResult<Today>>>()
  for (const result of results) fetchToday.mockResolvedValueOnce(result)
  return fetchToday
}

beforeEach(async () => {
  await todayResource(answering()).clear()
  await resourceAt('levels', answering()).clear()
})

describe('Given a copy saved by a previous opening of the app', () => {
  describe('When the app opens again and reads the resource', () => {
    it('Then should return the copy without asking the API', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      const fetchToday = answering()

      const copy = await todayResource(fetchToday).read()

      expect({ copy, requests: fetchToday.mock.calls.length }).toEqual({
        copy: CACHED,
        requests: 0,
      })
    })
  })
})

describe('Given a resource without a request in flight', () => {
  describe('When two screens refresh it at the same time', () => {
    it('Then should send one request and give both the same answer', async () => {
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday)

      const answers = await Promise.all([resource.refresh(), resource.refresh()])

      expect({ answers, requests: fetchToday.mock.calls.length }).toEqual({
        answers: [
          { status: 'ok', data: CACHED },
          { status: 'ok', data: CACHED },
        ],
        requests: 1,
      })
    })
  })
})

describe('Given a resource the API answered 10 s ago', () => {
  describe('When a screen refreshes it', () => {
    it('Then should answer the copy without a new request', async () => {
      const clock = { nowMs: 0 }
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday, clock)
      await resource.refresh()
      clock.nowMs = 10_000

      const answer = await resource.refresh()

      expect({ answer, requests: fetchToday.mock.calls.length }).toEqual({
        answer: { status: 'ok', data: CACHED },
        requests: 1,
      })
    })
  })

  describe('When a screen forces the refresh', () => {
    it('Then should ask the API again', async () => {
      const clock = { nowMs: 0 }
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday, clock)
      await resource.refresh()
      clock.nowMs = 10_000

      expect(await resource.refresh({ force: true })).toEqual({ status: 'ok', data: NEWER })
    })
  })
})

describe('Given a resource the API answered 30 s ago', () => {
  describe('When a screen refreshes it', () => {
    it('Then should ask the API again', async () => {
      const clock = { nowMs: 0 }
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday, clock)
      await resource.refresh()
      clock.nowMs = 30_000

      expect(await resource.refresh()).toEqual({ status: 'ok', data: NEWER })
    })
  })
})

describe('Given a screen that listens to a fresh resource', () => {
  describe('When the resource is invalidated, as when the queue empties', () => {
    it('Then should ask the API again and hand the screen the new data', async () => {
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday)
      await resource.refresh()
      const events: unknown[] = []
      resource.subscribe((event) => events.push(event))

      resource.invalidate()

      await vi.waitFor(() => expect(events).toEqual([{ status: 'ok', data: NEWER }]))
    })
  })
})

describe('Given a fresh resource no screen listens to', () => {
  describe('When it is invalidated and a screen refreshes it later', () => {
    it('Then should ask the API only on the refresh', async () => {
      const fetchToday = answering({ status: 'ok', data: CACHED }, { status: 'ok', data: NEWER })
      const resource = todayResource(fetchToday)
      await resource.refresh()

      resource.invalidate()
      const before = fetchToday.mock.calls.length
      const answer = await resource.refresh()

      expect({ before, answer }).toEqual({ before: 1, answer: { status: 'ok', data: NEWER } })
    })
  })
})

describe('Given two resources with copies and a screen listening to one of them', () => {
  describe('When the API answers 401 to the other in the background', () => {
    it('Then should delete both copies and tell the screen', async () => {
      const listened = resourceAt('levels', answering({ status: 'ok', data: CACHED }))
      await listened.refresh()
      const events: unknown[] = []
      listened.subscribe((event) => events.push(event))
      const other = todayResource(
        answering({ status: 'ok', data: CACHED }, { status: 'unauthenticated' }),
      )
      await other.refresh()

      await other.refresh({ force: true })

      expect({
        listened: await listened.read(),
        other: await other.read(),
        events,
      }).toEqual({ listened: null, other: null, events: [{ status: 'unauthenticated' }] })
    })
  })
})

describe('Given an API that does not answer', () => {
  describe('When the time limit of the resource passes', () => {
    it('Then the refresh should answer offline', async () => {
      const resource = todayResource(() => new Promise(() => {}), { nowMs: 0 }, 20)

      expect(await resource.refresh()).toEqual({ status: 'offline' })
    })
  })
})
