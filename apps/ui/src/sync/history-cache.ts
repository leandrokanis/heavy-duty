import type { HistoryPage, HistoryWorkout } from '@/features/history/history.types'
import { fetchWorkoutHistory } from '@/features/history/history-client'
import { historyRangeOf } from '@/features/history/history-range'
import { createResource } from './resource-cache'

// The first page of the history, the last 92 days, so the history opens without signal (issue #90).
export const historyResource = createResource<HistoryPage>({
  key: 'history',
  fetch: async () => {
    const range = historyRangeOf(0, Date.now())
    const result = await fetchWorkoutHistory(range)
    return result.status === 'ok'
      ? { status: 'ok', data: { range, workouts: result.workouts } }
      : result
  },
  toRow: (page, savedAtMs) => ({ key: 'history', savedAtMs, page }),
  fromRow: (row) => (row.key === 'history' ? row.page : undefined),
})

// Estimate: a year of older pages at about four workouts a week.
const SEEN_LIMIT = 200

// The workouts of the older pages listed before; the API is asked for them only page by page.
export const seenWorkoutsResource = createResource<HistoryWorkout[]>({
  key: 'historyWorkouts',
  fetch: async () => ({ status: 'offline' }),
  toRow: (workouts, savedAtMs) => ({ key: 'historyWorkouts', savedAtMs, workouts }),
  fromRow: (row) => (row.key === 'historyWorkouts' ? row.workouts : undefined),
})

export async function rememberWorkouts(workouts: HistoryWorkout[]): Promise<void> {
  if (workouts.length === 0) return
  const ids = new Set(workouts.map(({ id }) => id))
  const seen = (await seenWorkoutsResource.read()) ?? []
  const kept = seen.filter(({ id }) => !ids.has(id))
  await seenWorkoutsResource.store([...workouts, ...kept].slice(0, SEEN_LIMIT))
}

export async function forgetWorkout(workoutId: string): Promise<void> {
  const seen = await seenWorkoutsResource.read()
  if (seen?.some(({ id }) => id === workoutId)) {
    await seenWorkoutsResource.store(seen.filter(({ id }) => id !== workoutId))
  }
}
