import type { ActivityWindows } from '@/features/workout/windows.types'
import { fetchWindows } from '@/features/workout/windows-client'
import { createResource } from './resource-cache'

export const windowsResource = createResource<ActivityWindows>({
  key: 'windows',
  fetch: async () => {
    const result = await fetchWindows()
    return result.status === 'ok' ? { status: 'ok', data: result.windows } : result
  },
  toRow: (windows, savedAtMs) => ({ key: 'windows', savedAtMs, windows }),
  fromRow: (row) => (row.key === 'windows' ? row.windows : undefined),
})

export function clearCachedWindows(): Promise<void> {
  return windowsResource.clear()
}
