import type { APIResponse } from '@playwright/test'
import { test as base } from './window-simulation-fixtures.js'

export type GroupWindowState = { response?: APIResponse }

// The instant the phone reads as now, when a step fixes it; otherwise the real clock.
export type ScenarioClock = { fixedNowMs?: number }

export const test = base.extend<{ groupWindow: GroupWindowState; scenarioClock: ScenarioClock }>({
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires a destructured first argument.
  groupWindow: async ({}, use) => {
    await use({})
  },
  // biome-ignore lint/correctness/noEmptyPattern: Playwright requires a destructured first argument.
  scenarioClock: async ({}, use) => {
    await use({})
  },
})

export function windowsResponseOf(state: GroupWindowState): APIResponse {
  if (!state.response) {
    throw new Error('No list_activity_windows answer was recorded by a previous step')
  }
  return state.response
}

export function scenarioNowMs(clock: ScenarioClock): number {
  return clock.fixedNowMs ?? Date.now()
}

// The phone and the test runner share the time zone of the host, so the week starts on the
// same Monday at 00:00 for both, as on the phone (D74).
export function wednesdayNoonOfLastWeekMs(nowMs: number): number {
  const day = new Date(nowMs)
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7) - 5)
  day.setHours(12, 0, 0, 0)
  return day.getTime()
}
