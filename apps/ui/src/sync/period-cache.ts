import type { CurrentPeriod } from '@/features/period/period.types'
import { fetchCurrentPeriod, type PeriodResult } from '@/features/period/period-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedPeriod = PeriodResult | { status: 'ok'; period: CurrentPeriod; fromCache: true }

export const periodResource = createResource<CurrentPeriod>({
  key: 'period',
  fetch: async () => {
    const result = await fetchCurrentPeriod()
    return result.status === 'ok' ? { status: 'ok', data: result.period } : result
  },
  toRow: (period, savedAtMs) => ({ key: 'period', savedAtMs, period }),
  fromRow: (row) => (row.key === 'period' ? row.period : undefined),
})

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadPeriod(): Promise<LoadedPeriod> {
  const loaded = await loadThrough(periodResource)
  if (loaded.status !== 'ok') return loaded
  return loaded.fromCache
    ? { status: 'ok', period: loaded.data, fromCache: true }
    : { status: 'ok', period: loaded.data }
}

export function storePeriod(period: CurrentPeriod): Promise<void> {
  return periodResource.store(period)
}

export function clearCachedPeriod(): Promise<void> {
  return periodResource.clear()
}
