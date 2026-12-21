import type { Today } from '@/features/workout/today.types'
import { fetchToday, type TodayResult } from '@/features/workout/today-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedToday = TodayResult | { status: 'ok'; today: Today; fromCache: true }

export const todayResource = createResource<Today>({
  key: 'today',
  fetch: async () => {
    const result = await fetchToday()
    return result.status === 'ok' ? { status: 'ok', data: result.today } : result
  },
  toRow: (today, savedAtMs) => ({ key: 'today', savedAtMs, today }),
  fromRow: (row) => (row.key === 'today' ? row.today : undefined),
})

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadToday(): Promise<LoadedToday> {
  const loaded = await loadThrough(todayResource)
  if (loaded.status !== 'ok') return loaded
  return loaded.fromCache
    ? { status: 'ok', today: loaded.data, fromCache: true }
    : { status: 'ok', today: loaded.data }
}

export async function hasCachedToday(): Promise<boolean> {
  return (await todayResource.read()) !== null
}

export function clearCachedToday(): Promise<void> {
  return todayResource.clear()
}
