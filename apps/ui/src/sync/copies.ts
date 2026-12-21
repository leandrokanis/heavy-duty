import { historyResource, seenWorkoutsResource } from './history-cache'
import { levelsResource } from './levels-cache'
import { medalsResource } from './medals-cache'
import { periodResource } from './period-cache'
import { periodsResource } from './periods-cache'
import { todayResource } from './today-cache'
import { weekWindowsResource } from './weekly-windows-cache'
import { windowsResource } from './windows-cache'

// The copies of the API data on the device; the queue and the workout in progress are not copies.
const COPIES = [
  todayResource,
  windowsResource,
  levelsResource,
  weekWindowsResource,
  periodResource,
  periodsResource,
  medalsResource,
  historyResource,
  seenWorkoutsResource,
]

// The copies belong to the session that fetched them (ADR-019).
export async function clearCopies(): Promise<void> {
  await Promise.all(COPIES.map((copy) => copy.clear()))
}

// Once the queue sent the sets of a workout, these copies may be old. The workout of the day
// changes with the end of the workout, which its screen asks for itself.
const STALE_AFTER_SYNC = [
  windowsResource,
  levelsResource,
  weekWindowsResource,
  periodResource,
  periodsResource,
  medalsResource,
  historyResource,
]

export function invalidateCopies(): void {
  for (const copy of STALE_AFTER_SYNC) copy.invalidate()
}
