import type { PeriodList } from '@/features/period/period.types'
import { fetchPeriods } from '@/features/period/period-client'
import { createResource } from './resource-cache'

export const periodsResource = createResource<PeriodList>({
  key: 'periods',
  fetch: async () => {
    const result = await fetchPeriods()
    return result.status === 'ok' ? { status: 'ok', data: result.list } : result
  },
  toRow: (list, savedAtMs) => ({ key: 'periods', savedAtMs, list }),
  fromRow: (row) => (row.key === 'periods' ? row.list : undefined),
})

export function clearCachedPeriods(): Promise<void> {
  return periodsResource.clear()
}
