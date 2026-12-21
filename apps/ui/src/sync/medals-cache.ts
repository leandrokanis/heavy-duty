import type { Medal, Medals } from '@/features/medals/medals.types'
import type { MedalsResult } from '@/features/medals/medals-client'
import { fetchMedals } from '@/features/medals/medals-client'
import { createResource, loadThrough } from './resource-cache'

export type LoadedMedals =
  | { status: 'ok'; medals: Medals; awardedNow: Medal[]; fromCache?: true }
  | Exclude<MedalsResult, { status: 'ok' }>

export const medalsResource = createResource<Medals>({
  key: 'medals',
  fetch: async () => {
    const result = await fetchMedals()
    return result.status === 'ok' ? { status: 'ok', data: result.medals } : result
  },
  toRow: (medals, savedAtMs) => ({ key: 'medals', savedAtMs, medals }),
  fromRow: (row) => (row.key === 'medals' ? row.medals : undefined),
})

// The medals the API awarded since the copy on the device; none on the first read, so an app
// opened for the first time shows no medal from the past drop from the top (D104).
function awardedSince(previous: Medals | null, current: Medals): Medal[] {
  if (previous === null) return []
  const before = new Set(
    previous.medals.filter(({ awardedAt }) => awardedAt !== null).map(({ code }) => code),
  )
  return current.medals.filter(({ code, awardedAt }) => awardedAt !== null && !before.has(code))
}

// A 200 refreshes the copy and a 401 deletes the copies; network, timeout and 5xx fall back to the copy.
export async function loadMedals(): Promise<LoadedMedals> {
  const previous = await medalsResource.read()
  const loaded = await loadThrough(medalsResource)
  if (loaded.status !== 'ok') return loaded
  if (loaded.fromCache)
    return { status: 'ok', medals: loaded.data, awardedNow: [], fromCache: true }
  return { status: 'ok', medals: loaded.data, awardedNow: awardedSince(previous, loaded.data) }
}

export function clearCachedMedals(): Promise<void> {
  return medalsResource.clear()
}
