import { weekStartOf } from '@/features/workout/week'
import type { WeekWindows } from '@/features/workout/weekly-windows.types'
import { fetchWeekWindows } from '@/features/workout/weekly-windows-client'
import { createResource } from './resource-cache'

// The API counts the week from Monday 00:00 of the device. The phone has no outcome of the windows,
// so the screen shows a copy only within its own week, with no provisional value (D77).
export const weekWindowsResource = createResource<WeekWindows>({
  key: 'weekWindows',
  fetch: async () => {
    const result = await fetchWeekWindows(new Date(weekStartOf(Date.now())).toISOString())
    return result.status === 'ok' ? { status: 'ok', data: result.week } : result
  },
  toRow: (week, savedAtMs) => ({ key: 'weekWindows', savedAtMs, week }),
  fromRow: (row) => (row.key === 'weekWindows' ? row.week : undefined),
})

export function clearCachedWeekWindows(): Promise<void> {
  return weekWindowsResource.clear()
}
