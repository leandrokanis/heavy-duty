import type { CurrentPeriod } from '@/features/period/period.types'
import { fetchCurrentPeriod } from '@/features/period/period-client'
import { createResource } from './resource-cache'

export const periodResource = createResource<CurrentPeriod>({
  key: 'period',
  fetch: async () => {
    const result = await fetchCurrentPeriod()
    return result.status === 'ok' ? { status: 'ok', data: result.period } : result
  },
  toRow: (period, savedAtMs) => ({ key: 'period', savedAtMs, period }),
  fromRow: (row) => (row.key === 'period' ? row.period : undefined),
})

export function storePeriod(period: CurrentPeriod): Promise<void> {
  return periodResource.store(period)
}

export function clearCachedPeriod(): Promise<void> {
  return periodResource.clear()
}
