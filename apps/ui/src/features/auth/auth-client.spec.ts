import { describe, expect, it, vi } from 'vitest'
import { todayBody } from '@/features/workout/test-today'
import { loadThrough } from '@/sync/resource-cache'
import { hasCachedToday, todayResource } from '@/sync/today-cache'
import { fetchSession, signOut } from './auth-client'

function stubCaches(names: string[]) {
  const deleted: string[] = []
  vi.stubGlobal('caches', {
    keys: async () => names,
    delete: async (name: string) => {
      deleted.push(name)
      return true
    },
  })
  return deleted
}

describe('Given caches named serwist-precache-v2-x, pages and others', () => {
  describe('When signOut is called', () => {
    it('Then should request DELETE /api/auth/session and delete pages and others but keep serwist-precache-v2-x', async () => {
      const fetchMock = vi.fn(async () => new Response(null, { status: 204 }))
      vi.stubGlobal('fetch', fetchMock)
      const deleted = stubCaches(['serwist-precache-v2-x', 'pages', 'others'])

      await signOut()

      expect({ requests: fetchMock.mock.calls, deleted: deleted.sort() }).toEqual({
        requests: [['/api/auth/session', { method: 'DELETE', credentials: 'same-origin' }]],
        deleted: ['others', 'pages'],
      })
    })
  })
})

describe('Given the session endpoint', () => {
  describe('When it answers 200, 401 or the network fails', () => {
    it('Then fetchSession should return authenticated, unauthenticated and offline', async () => {
      const answers = [
        async () => new Response('{}', { status: 200 }),
        async () => new Response('{}', { status: 401 }),
        async () => {
          throw new TypeError('Failed to fetch')
        },
      ]
      const fetchMock = vi.fn()
      for (const answer of answers) fetchMock.mockImplementationOnce(answer)
      vi.stubGlobal('fetch', fetchMock)

      const states = [await fetchSession(), await fetchSession(), await fetchSession()]

      expect({ states, request: fetchMock.mock.calls[0] }).toEqual({
        states: ['authenticated', 'unauthenticated', 'offline'],
        request: ['/api/auth/session', expect.objectContaining({ credentials: 'same-origin' })],
      })
    })
  })
})

describe('Given a copy of the workout of the day on the device', () => {
  describe('When signOut is called', () => {
    it('Then the copy should be deleted', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_path: string, init?: RequestInit) =>
          init?.method === 'DELETE'
            ? new Response(null, { status: 204 })
            : new Response(JSON.stringify(todayBody()), { status: 200 }),
        ),
      )
      await loadThrough(todayResource)
      const before = await hasCachedToday()

      await signOut()

      expect({ before, after: await hasCachedToday() }).toEqual({ before: true, after: false })
    })
  })
})

describe('Given a session endpoint that does not answer', () => {
  describe('When 3 s pass', () => {
    it('Then fetchSession should return offline', async () => {
      vi.useFakeTimers()
      vi.stubGlobal(
        'fetch',
        vi.fn(
          (_path: string, init?: RequestInit) =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener('abort', () =>
                reject(new DOMException('', 'AbortError')),
              )
            }),
        ),
      )

      const state = fetchSession()
      await vi.advanceTimersByTimeAsync(3000)

      expect(await state).toBe('offline')
      vi.useRealTimers()
    })
  })
})
