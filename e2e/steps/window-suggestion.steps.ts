import { expect, type Page } from '@playwright/test'
import { createBdd, type DataTable } from 'playwright-bdd'
import { postPlannedExercise } from './catalog-api.js'
import { test } from './group-window-fixtures.js'
import { programIdOf } from './program-fixtures.js'
import { addDay, createProgram, toExerciseSlug, toLoadG, toTarget } from './program-helpers.js'
import { recordWorkout } from './workout-fixtures.js'

const { Given, Then } = createBdd(test)

const HOUR_MS = 60 * 60 * 1000

Given(
  'an active program with goal {string} and these days:',
  async ({ request, program }, goal: string, table: DataTable) => {
    await createProgram(request, program, 'Programa do dia', goal)
    const rows = table.hashes()
    program.letter = rows[0]?.day ?? 'A'
    for (const letter of new Set(rows.map((row) => row.day ?? ''))) {
      expect((await addDay(request, program, letter)).status()).toBe(201)
    }
    for (const row of rows) {
      const { targetReps, targetSeconds } = toTarget(row.target ?? '')
      const response = await postPlannedExercise(request, programIdOf(program), row.day ?? '', {
        exerciseSlug: await toExerciseSlug(request, row.exercise ?? ''),
        sets: Number(row.sets),
        ...(targetReps === null ? { targetSeconds } : { targetReps }),
        loadG: toLoadG(row.load ?? ''),
        restSeconds: Number(row.rest),
      })
      expect(response.status()).toBe(201)
    }
  },
)

// The letter of the workout sets the program sequence, and the API runs with the real clock.
Given(
  '{int} sets of {string} of {int} reps with {string} are recorded {int} hour(s) ago on the day {string}',
  async (
    { request, program },
    count: number,
    name: string,
    reps: number,
    load: string,
    hours: number,
    letter: string,
  ) => {
    const exerciseSlug = await toExerciseSlug(request, name)
    const sets = Array.from({ length: count }, () => ({
      exerciseSlug,
      loadG: toLoadG(load),
      reps,
    }))
    recordWorkout(
      programIdOf(program),
      letter,
      sets,
      new Date(Date.now() - hours * HOUR_MS).toISOString(),
    )
  },
)

// The colour a CSS token resolves to on the page, in the theme in use.
async function tokenColor(page: Page, token: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement('span')
    probe.style.color = `var(${name})`
    document.body.append(probe)
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }, token)
}

// The letter circle is the first text of each row; the suggested one is filled with the accent.
Then(
  'only the day {string} should show the colour of the suggested day',
  async ({ page }, letter: string) => {
    const accent = await tokenColor(page, '--color-accent')
    const rows = page.getByRole('main').getByRole('listitem').getByRole('button')
    const circles = await rows.evaluateAll((buttons) =>
      buttons.map((button) => {
        const circle = button.firstElementChild as HTMLElement
        return { letter: circle.textContent, background: getComputedStyle(circle).backgroundColor }
      }),
    )
    const label = page
      .getByRole('button', { name: /Sugerida/ })
      .getByText('Sugerida', { exact: true })

    expect(
      circles.filter(({ background }) => background === accent).map((row) => row.letter),
    ).toEqual([letter])
    await expect(label).toHaveCSS('color', accent)
  },
)
