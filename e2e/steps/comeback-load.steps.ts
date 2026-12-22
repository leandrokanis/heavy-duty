import { DatabaseSync } from 'node:sqlite'
import { expect } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { API_DATABASE_PATH } from './api-server.js'
import { test } from './program-fixtures.js'
import { toLoadG } from './program-helpers.js'

const { Then } = createBdd(test)

// The planned load each set of the workout froze in the API, in the order of the sets.
function readPlannedLoadsFrom(exerciseName: string, from: string): number[] {
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    const rows = db
      .prepare(
        `SELECT s.planned_load_g AS plannedLoadG
           FROM workout_sets s JOIN exercises e ON e.id = s.exercise_id
          WHERE e.name = ? AND s.performed_at >= ? ORDER BY s.performed_at`,
      )
      .all(exerciseName, from) as { plannedLoadG: number }[]
    return rows.map(({ plannedLoadG }) => plannedLoadG)
  } finally {
    db.close()
  }
}

Then(
  'the sets of {string} from {string} should keep the planned loads {string}',
  // biome-ignore lint/correctness/noEmptyPattern: playwright-bdd requires a destructured first argument.
  async ({}, name: string, from: string, loads: string) => {
    await expect
      .poll(() => readPlannedLoadsFrom(name, from))
      .toEqual(loads.split(',').map((load) => toLoadG(load.trim())))
  },
)
