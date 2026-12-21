import 'fake-indexeddb/auto'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SUPINO_RETO, todayBody, todayDay } from '@/features/workout/test-today'
import type { Today } from '@/features/workout/today.types'
import { createResource, type FetchResult } from './resource-cache'
import { useCachedResource } from './use-cached-resource'

const CACHED = todayBody()
const NEWER = todayBody([todayDay('B', 'Inferior', [SUPINO_RETO])], 'B')

type Clock = { nowMs: number }

function todayResource(fetchToday: () => Promise<FetchResult<Today>>, clock: Clock = { nowMs: 0 }) {
  return createResource<Today>({
    key: 'today',
    fetch: fetchToday,
    toRow: (today, savedAtMs) => ({ key: 'today', savedAtMs, today }),
    fromRow: (row) => (row.key === 'today' ? row.today : undefined),
    now: () => clock.nowMs,
  })
}

function answering(...results: FetchResult<Today>[]) {
  const fetchToday = vi.fn<() => Promise<FetchResult<Today>>>()
  for (const result of results) fetchToday.mockResolvedValueOnce(result)
  return fetchToday
}

beforeEach(async () => {
  await todayResource(answering()).clear()
})

describe('Given a resource the API answered in this page', () => {
  describe('When a screen mounts with it', () => {
    it('Then the first render should show the data', async () => {
      const resource = todayResource(answering({ status: 'ok', data: CACHED }))
      await resource.refresh()

      const { result } = renderHook(() => useCachedResource(resource))

      expect(result.current.state).toEqual({ status: 'ok', data: CACHED })
    })
  })
})

describe('Given a copy saved by a previous opening and an API that has not answered yet', () => {
  describe('When a screen mounts with the resource', () => {
    it('Then should show the copy without waiting for the API', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      const resource = todayResource(() => new Promise(() => {}))

      const { result } = renderHook(() => useCachedResource(resource))

      await waitFor(() => expect(result.current.state).toEqual({ status: 'ok', data: CACHED }))
    })
  })
})

describe('Given a copy saved by a previous opening', () => {
  describe('When the API answers newer data', () => {
    it('Then should show the newer data', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      const resource = todayResource(answering({ status: 'ok', data: NEWER }))

      const { result } = renderHook(() => useCachedResource(resource))

      await waitFor(() => expect(result.current.state).toEqual({ status: 'ok', data: NEWER }))
    })
  })
})

describe('Given no copy on the device', () => {
  describe('When the screen mounts', () => {
    it('Then should be loading until the API answers', () => {
      const resource = todayResource(() => new Promise(() => {}))

      const { result } = renderHook(() => useCachedResource(resource))

      expect(result.current.state).toEqual({ status: 'loading' })
    })
  })

  describe('When the API fails by network', () => {
    it('Then should be offline', async () => {
      const resource = todayResource(answering({ status: 'offline' }))

      const { result } = renderHook(() => useCachedResource(resource))

      await waitFor(() => expect(result.current.state).toEqual({ status: 'offline' }))
    })
  })
})

describe('Given a screen showing a copy', () => {
  describe('When the API answers the same data', () => {
    it('Then should keep the same state, so the screen does not render again', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      let answer: (result: FetchResult<Today>) => void = () => {}
      const resource = todayResource(
        () =>
          new Promise((resolve) => {
            answer = resolve
          }),
      )
      const { result } = renderHook(() => useCachedResource(resource))
      await waitFor(() => expect(result.current.state.status).toBe('ok'))
      const shown = result.current.state

      await act(async () => {
        answer({ status: 'ok', data: structuredClone(CACHED) })
        await resource.refresh()
      })

      expect(result.current.state).toBe(shown)
    })
  })

  describe('When the API answers 401', () => {
    it('Then should be unauthenticated', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      const resource = todayResource(answering({ status: 'unauthenticated' }))

      const { result } = renderHook(() => useCachedResource(resource))

      await waitFor(() => expect(result.current.state).toEqual({ status: 'unauthenticated' }))
    })
  })

  describe('When the API fails by network', () => {
    it('Then should keep showing the copy', async () => {
      await todayResource(answering({ status: 'ok', data: CACHED })).refresh()
      const fetchToday = answering({ status: 'offline' })
      const resource = todayResource(fetchToday)

      const { result } = renderHook(() => useCachedResource(resource))
      await waitFor(() => expect(fetchToday).toHaveBeenCalledTimes(1))

      await waitFor(() => expect(result.current.state).toEqual({ status: 'ok', data: CACHED }))
    })
  })
})
