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
]

// The copies belong to the session that fetched them (ADR-019).
export async function clearCopies(): Promise<void> {
  await Promise.all(COPIES.map((copy) => copy.clear()))
}

// Once the queue sent the sets of a workout, the game copies may be old. The workout of the day
// changes with the end of the workout, which the screen asks for itself.
export function invalidateCopies(): void {
  for (const copy of COPIES) if (copy !== todayResource) copy.invalidate()
}
