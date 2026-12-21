import type { ActivityWindows } from '@/features/workout/windows.types'
import { fetchWindows, type WindowsResult } from '@/features/workout/windows-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedWindows =
  | WindowsResult
  | { status: 'ok'; windows: ActivityWindows; fromCache: true }

export const windowsResource = createResource<ActivityWindows>({
  key: 'windows',
  fetch: async () => {
    const result = await fetchWindows()
    return result.status === 'ok' ? { status: 'ok', data: result.windows } : result
  },
  toRow: (windows, savedAtMs) => ({ key: 'windows', savedAtMs, windows }),
  fromRow: (row) => (row.key === 'windows' ? row.windows : undefined),
})

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadWindows(): Promise<LoadedWindows> {
  const loaded = await loadThrough(windowsResource)
  if (loaded.status !== 'ok') return loaded
  return loaded.fromCache
    ? { status: 'ok', windows: loaded.data, fromCache: true }
    : { status: 'ok', windows: loaded.data }
}

export function clearCachedWindows(): Promise<void> {
  return windowsResource.clear()
}
