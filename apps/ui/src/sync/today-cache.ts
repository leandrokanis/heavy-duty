import type { Today } from '@/features/workout/today.types'
import { fetchToday } from '@/features/workout/today-client'
import { createResource } from './resource-cache'

export const todayResource = createResource<Today>({
  key: 'today',
  fetch: async () => {
    const result = await fetchToday()
    return result.status === 'ok' ? { status: 'ok', data: result.today } : result
  },
  toRow: (today, savedAtMs) => ({ key: 'today', savedAtMs, today }),
  fromRow: (row) => (row.key === 'today' ? row.today : undefined),
})

export async function hasCachedToday(): Promise<boolean> {
  return (await todayResource.read()) !== null
}

export function clearCachedToday(): Promise<void> {
  return todayResource.clear()
}
