import type { PeriodList } from '@/features/period/period.types'
import { fetchPeriods, type PeriodListResult } from '@/features/period/period-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedPeriods = PeriodListResult | { status: 'ok'; list: PeriodList; fromCache: true }

export const periodsResource = createResource<PeriodList>({
  key: 'periods',
  fetch: async () => {
    const result = await fetchPeriods()
    return result.status === 'ok' ? { status: 'ok', data: result.list } : result
  },
  toRow: (list, savedAtMs) => ({ key: 'periods', savedAtMs, list }),
  fromRow: (row) => (row.key === 'periods' ? row.list : undefined),
})

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadPeriods(): Promise<LoadedPeriods> {
  const loaded = await loadThrough(periodsResource)
  if (loaded.status !== 'ok') return loaded
  return loaded.fromCache
    ? { status: 'ok', list: loaded.data, fromCache: true }
    : { status: 'ok', list: loaded.data }
}

export function clearCachedPeriods(): Promise<void> {
  return periodsResource.clear()
}
