import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import {
  type APIRequestContext,
  type Browser,
  devices,
  type Page,
  request,
  test,
} from '@playwright/test'
import { API_DATABASE_PATH } from '../steps/api-server.js'
import {
  addVirtualAuthenticator,
  enroll,
  SESSION_COOKIE_NAME,
  signInWithCookie,
} from '../steps/auth-fixtures.js'
import {
  APP_BASE_URL,
  type ExerciseBody,
  postExercise,
  postMuscle,
  postPlannedExercise,
  postProgram,
  postProgramDay,
} from '../steps/catalog-api.js'
import { recordWorkout } from '../steps/workout-fixtures.js'

type Screen = 'today' | 'map' | 'period' | 'history'

type Step = {
  label: string
  screen: Screen
  // The section of the first visit to a screen, in the flow of the spec, or a revisit.
  kind: 'open' | 'first' | 'revisit'
  go: (page: Page) => Promise<void>
}

type StepResult = { label: string; kind: Step['kind']; usefulMs: number; apiRequests: number }

type Network = { name: string; latencyMs: number; downloadBps: number; uploadBps: number }

// Fast is the machine as it is; slow follows the "3G" preset of the Chromium DevTools.
const NETWORKS: Network[] = [
  { name: 'rápida', latencyMs: 0, downloadBps: -1, uploadBps: -1 },
  { name: 'lenta', latencyMs: 563, downloadBps: (1440 * 1024) / 8, uploadBps: (675 * 1024) / 8 },
]

const RUNS = Number(process.env.PERF_RUNS ?? 3)
// Time for the requests a screen starts after it shows to land in the count of its step.
const SETTLE_MS = Number(process.env.PERF_SETTLE_MS ?? 3000)
const DAY_MS = 24 * 60 * 60 * 1000
const PERIOD_MS = 84 * DAY_MS

function tab(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Seções' }).getByRole('link', { name })
}

const STEPS: Step[] = [
  { label: 'Abrir o app (treino do dia)', screen: 'today', kind: 'open', go: async () => {} },
  { label: 'Mapa', screen: 'map', kind: 'first', go: (page) => tab(page, 'Mapa').click() },
  { label: 'Período', screen: 'period', kind: 'first', go: (page) => tab(page, 'Período').click() },
  {
    label: 'Treino do dia',
    screen: 'today',
    kind: 'first',
    go: (page) => tab(page, 'Treino').click(),
  },
  {
    label: 'Histórico',
    screen: 'history',
    kind: 'first',
    go: (page) => page.getByRole('link', { name: 'Histórico' }).click(),
  },
  {
    label: 'Treino do dia',
    screen: 'today',
    kind: 'revisit',
    go: (page) => page.getByRole('link', { name: 'Voltar ao treino do dia' }).click(),
  },
  { label: 'Mapa', screen: 'map', kind: 'revisit', go: (page) => tab(page, 'Mapa').click() },
  {
    label: 'Período',
    screen: 'period',
    kind: 'revisit',
    go: (page) => tab(page, 'Período').click(),
  },
  {
    label: 'Treino do dia',
    screen: 'today',
    kind: 'revisit',
    go: (page) => tab(page, 'Treino').click(),
  },
  {
    label: 'Histórico',
    screen: 'history',
    kind: 'revisit',
    go: (page) => page.getByRole('link', { name: 'Histórico' }).click(),
  },
]

// The screen is useful when its data shows and no main element is busy.
function isUseful(screen: Screen): boolean {
  if (document.querySelector('main[aria-busy="true"]')) return false
  const h1 = document.querySelector('main h1')?.textContent ?? ''
  if (screen === 'today')
    return h1 === 'Heavy Duty' && !!document.querySelector('main ul li button')
  if (screen === 'map') {
    return document.querySelectorAll('ul[aria-label="Grupos musculares"] button').length >= 11
  }
  if (screen === 'period') return !!document.querySelector('[aria-label="Semana do período"]')
  return h1 === 'Histórico' && !!document.querySelector('ul[aria-label="Treinos"] a')
}

async function seed(api: APIRequestContext): Promise<void> {
  const muscle = await postMuscle(api, { name: 'peitoral maior', muscleGroupSlug: 'chest' })
  if (![201, 409].includes(muscle.status())) throw new Error(`muscle: ${muscle.status()}`)
  const muscles = (await (await api.get(`${APP_BASE_URL}/api/muscles`)).json()) as {
    muscles: { name: string; slug: string }[]
  }
  const muscleSlug = muscles.muscles.find(({ name }) => name === 'peitoral maior')?.slug
  const exercise = await postExercise(api, {
    name: 'Supino reto',
    kind: 'reps',
    primaryMuscleSlugs: [muscleSlug],
  })
  if (![201, 409].includes(exercise.status())) throw new Error(`exercise: ${exercise.status()}`)
  const exercises = (await (await api.get(`${APP_BASE_URL}/api/exercises`)).json()) as {
    exercises: (ExerciseBody & { slug: string })[]
  }
  const exerciseSlug = exercises.exercises.find(({ name }) => name === 'Supino reto')?.slug ?? ''
  const program = (await (
    await postProgram(api, { name: 'Programa da medição', goal: 'hypertrophy' })
  ).json()) as { id: string }
  for (const letter of ['A', 'B']) {
    await postProgramDay(api, program.id, { letter })
    await postPlannedExercise(api, program.id, letter, {
      exerciseSlug,
      sets: 3,
      targetReps: 10,
      loadG: 40_000,
      restSeconds: 90,
    })
  }
  const nowMs = Date.now()
  for (const daysAgo of [9, 6, 3, 1]) {
    const startedAt = new Date(nowMs - daysAgo * DAY_MS).toISOString()
    const sets = [1, 2, 3].map(() => ({ exerciseSlug, loadG: 40_000, reps: 10 }))
    recordWorkout(program.id, daysAgo % 2 ? 'A' : 'B', sets, startedAt)
  }
  const db = new DatabaseSync(API_DATABASE_PATH)
  try {
    db.exec('PRAGMA busy_timeout = 5000')
    db.exec('DELETE FROM period_snapshots')
    db.exec('DELETE FROM periods')
    const startsAtMs = nowMs - 20 * DAY_MS
    db.prepare(
      'INSERT INTO periods (id, number, starts_at, ends_at, intention, frozen_at) VALUES (?, 1, ?, ?, NULL, NULL)',
    ).run(
      randomUUID(),
      new Date(startsAtMs).toISOString(),
      new Date(startsAtMs + PERIOD_MS).toISOString(),
    )
  } finally {
    db.close()
  }
}

async function measureRun(
  browser: Browser,
  sessionCookie: string,
  network: Network,
): Promise<StepResult[]> {
  const { defaultBrowserType: _, ...phone } = devices['Pixel 7']
  // The emulated network does not slow the requests a service worker forwards, so the measurement
  // runs without it; the data of the screens never comes from it (ADR-019).
  const context = await browser.newContext({
    ...phone,
    baseURL: APP_BASE_URL,
    serviceWorkers: 'block',
  })
  await signInWithCookie(context, sessionCookie)
  // The check of the screen is defined in each document, before any script of the app.
  await context.addInitScript(`window.isUsefulInPage = ${isUseful.toString()}`)
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: network.latencyMs,
    downloadThroughput: network.downloadBps,
    uploadThroughput: network.uploadBps,
  })
  let apiRequests = 0
  page.on('request', (sent) => {
    const url = new URL(sent.url())
    if (!url.pathname.startsWith('/api/')) return
    apiRequests += 1
    if (process.env.PERF_LOG_URLS) console.log(sent.method(), url.pathname)
  })
  const results: StepResult[] = []
  for (const step of STEPS) {
    apiRequests = 0
    if (process.env.PERF_LOG_URLS) console.log(`-- ${network.name}: ${step.label}`)
    let usefulMs: number
    if (step.kind === 'open') {
      await page.goto('/')
      // From the start of the navigation of the document.
      usefulMs = await (
        await page.waitForFunction(
          (screen) => (isUsefulInPage(screen) ? performance.now() : 0),
          step.screen,
          { polling: 'raf', timeout: 120_000 },
        )
      ).jsonValue()
    } else {
      await page.evaluate(() => {
        const marks = window as unknown as { navStartMs?: number }
        marks.navStartMs = undefined
        document.addEventListener(
          'click',
          () => {
            marks.navStartMs = performance.now()
          },
          { capture: true, once: true },
        )
      })
      await step.go(page)
      usefulMs = await (
        await page.waitForFunction(
          (screen) => {
            const start = (window as unknown as { navStartMs?: number }).navStartMs
            return start !== undefined && isUsefulInPage(screen) ? performance.now() - start : 0
          },
          step.screen,
          { polling: 'raf', timeout: 120_000 },
        )
      ).jsonValue()
    }
    await page.waitForTimeout(SETTLE_MS)
    results.push({ label: step.label, kind: step.kind, usefulMs, apiRequests })
  }
  await context.close()
  return results
}

// The check runs inside the page, so it goes in by its source.
declare function isUsefulInPage(screen: Screen): boolean

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
}

function report(network: Network, runs: StepResult[][]): string {
  const rows = STEPS.map((step, index) => {
    const usefulMs = median(runs.map((run) => run[index]?.usefulMs ?? 0))
    const requests = median(runs.map((run) => run[index]?.apiRequests ?? 0))
    const kind = { open: 'abertura', first: '1ª visita', revisit: 'já vista' }[step.kind]
    return `| ${index + 1} | ${step.label} | ${kind} | ${Math.round(usefulMs)} | ${requests} |`
  })
  const sumOf = (pick: (result: StepResult) => number, from: number, to: number) =>
    median(
      runs.map((run) => run.slice(from, to).reduce((total, result) => total + pick(result), 0)),
    )
  const revisits = runs.map((run) => run.filter(({ kind }) => kind === 'revisit'))
  const revisitMs = median(
    revisits.map((run) => run.reduce((total, { usefulMs }) => total + usefulMs, 0) / run.length),
  )
  return [
    `### Rede ${network.name} (mediana de ${runs.length} execuções)`,
    '',
    '| # | Tela | Visita | Tela útil (ms) | Requisições /api |',
    '|---|---|---|---|---|',
    ...rows,
    '',
    `- Requisições /api no fluxo típico (passos 1 a 4): ${sumOf(({ apiRequests }) => apiRequests, 0, 4)}`,
    `- Requisições /api no fluxo inteiro: ${sumOf(({ apiRequests }) => apiRequests, 0, STEPS.length)}`,
    `- Tempo médio até a tela útil nas telas já vistas: ${Math.round(revisitMs)} ms`,
  ].join('\n')
}

test('navigation between the screens of the app', async ({ browser }) => {
  const authContext = await browser.newContext({ baseURL: APP_BASE_URL })
  const authPage = await authContext.newPage()
  await addVirtualAuthenticator(authPage)
  const sessionCookie = `${SESSION_COOKIE_NAME}=${await enroll(authPage)}`
  await authContext.close()
  const api = await request.newContext({ extraHTTPHeaders: { cookie: sessionCookie } })
  await seed(api)
  await api.dispose()

  const reports: string[] = []
  for (const network of NETWORKS) {
    const runs: StepResult[][] = []
    for (let run = 0; run < RUNS; run += 1) {
      runs.push(await measureRun(browser, sessionCookie, network))
    }
    reports.push(report(network, runs))
  }
  console.log(`\n${reports.join('\n\n')}\n`)
})
