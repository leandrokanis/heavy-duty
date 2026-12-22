import { expect } from '@playwright/test'
import { createBdd } from 'playwright-bdd'
import { callMcpTool } from './catalog-api.js'
import { test } from './program-fixtures.js'

const { When, Then } = createBdd(test)

type GroupLevel = { muscleGroup: { slug: string }; points: number }

When('the athlete lowers the RPE by {int} steps', async ({ page }, steps: number) => {
  for (let step = 0; step < steps; step += 1) {
    await page.getByRole('button', { name: 'Diminuir RPE', exact: true }).click()
  }
})

// The set reaches the API through the queue, so the bar is read until it shows the gain.
Then(
  'the group {string} should have {int} points on the bar through MCP',
  async ({ request }, slug: string, points: number) => {
    await expect
      .poll(async () => {
        const response = await callMcpTool(request, 'list_muscle_group_levels', {})
        const body = (await response.json()) as {
          result?: { structuredContent?: { groups: GroupLevel[] } }
        }
        return body.result?.structuredContent?.groups.find((row) => row.muscleGroup.slug === slug)
          ?.points
      })
      .toBe(points)
  },
)
