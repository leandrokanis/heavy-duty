import type { MuscleGroupLevels } from '@/features/workout/levels.types'
import { fetchLevels, type LevelsResult } from '@/features/workout/levels-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedLevels =
  | LevelsResult
  | { status: 'ok'; levels: MuscleGroupLevels; fromCache: true }

export const levelsResource = createResource<MuscleGroupLevels>({
  key: 'levels',
  fetch: async () => {
    const result = await fetchLevels()
    return result.status === 'ok' ? { status: 'ok', data: result.levels } : result
  },
  toRow: (levels, savedAtMs) => ({ key: 'levels', savedAtMs, levels }),
  fromRow: (row) => (row.key === 'levels' ? row.levels : undefined),
})

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadLevels(): Promise<LoadedLevels> {
  const loaded = await loadThrough(levelsResource)
  if (loaded.status !== 'ok') return loaded
  return loaded.fromCache
    ? { status: 'ok', levels: loaded.data, fromCache: true }
    : { status: 'ok', levels: loaded.data }
}

export function clearCachedLevels(): Promise<void> {
  return levelsResource.clear()
}
