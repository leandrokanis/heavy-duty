import 'fake-indexeddb/auto'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { groupLevel } from '@/features/body-map/test-body-map'
import { fetchMedals } from '@/features/medals/medals-client'
import { HIDDEN, LEVEL_10_IN_CHEST } from '@/features/medals/test-medals'
import { fetchLevels } from '@/features/workout/levels-client'
import { clearCopies } from '@/sync/copies'
import { levelsResource } from '@/sync/levels-cache'
import { medalsResource } from '@/sync/medals-cache'
import { periodResource } from '@/sync/period-cache'
import { periodsResource } from '@/sync/periods-cache'
import type { PeriodListItem } from './period.types'
import { fetchCurrentPeriod, fetchPeriods } from './period-client'
import { PeriodScreen } from './period-screen'
import { testPeriod } from './test-period'
import { frozenPeriod } from './test-snapshot'

vi.mock('./period-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./period-client')>()),
  fetchCurrentPeriod: vi.fn(),
  fetchPeriods: vi.fn(),
}))
vi.mock('@/features/workout/levels-client', () => ({ fetchLevels: vi.fn() }))
vi.mock('@/features/medals/medals-client', () => ({ fetchMedals: vi.fn() }))
vi.mock('@simplewebauthn/browser', () => ({
  browserSupportsWebAuthn: () => true,
  startAuthentication: vi.fn(),
}))

// The clients are the boundary with the API; the copies on the device are real (fake-indexeddb).
const fetchPeriodMock = vi.mocked(fetchCurrentPeriod)
const fetchLevelsMock = vi.mocked(fetchLevels)
const fetchMedalsMock = vi.mocked(fetchMedals)
const SAO_PAULO = 'America/Sao_Paulo'
// Wednesday of week 2 of the test period.
const NOW_MS = Date.parse('2026-12-02T15:00:00.000Z')

function stubCopies(period = testPeriod(), periods: PeriodListItem[] = []) {
  fetchPeriodMock.mockResolvedValue({ status: 'ok', period })
  vi.mocked(fetchPeriods).mockResolvedValue({
    status: 'ok',
    list: { now: period.now, periods },
  })
  fetchLevelsMock.mockResolvedValue({
    status: 'ok',
    levels: { now: period.now, groups: [groupLevel('chest'), groupLevel('back')] },
  })
  fetchMedalsMock.mockResolvedValue({ status: 'offline' })
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  vi.setSystemTime(NOW_MS)
})

// The screen leaves before the copies go, or it would ask the API again with the old answers.
afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  vi.clearAllMocks()
  await clearCopies()
})

describe('Given the current period on the device', () => {
  describe('When the athlete opens the period (US-F11-01)', () => {
    it('Then should show the period, the week of now, the start and the end 12 weeks later', async () => {
      stubCopies()

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      const week = await screen.findByRole('region', { name: 'Semana do período' })
      expect({
        title: screen.getByRole('heading', { level: 1 }).textContent,
        number: screen.getByText('Período 1 · 12 semanas') !== null,
        week: within(week).getByText('Semana 2 de 12') !== null,
        days: within(week).getByText('De 23 de nov. a 14 de fev.') !== null,
      }).toEqual({ title: 'Período', number: true, week: true, days: true })
    })

    it('Then should invite to write the intention', async () => {
      stubCopies()

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByRole('button', { name: 'Escrever a frase' })).toBeInTheDocument()
    })

    it('Then should show the goals of the period against their targets', async () => {
      stubCopies()

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      await screen.findByRole('heading', { name: 'Metas do período' })
      expect([
        screen.getByText('68 %'),
        screen.getByText('Meta do período: 70 %'),
        screen.getByText('+12 %'),
        screen.getByText('Meta do período: +20 %'),
      ]).toHaveLength(4)
    })

    it('Then should list the level of each group', async () => {
      stubCopies()

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      const levels = await screen.findByRole('list', { name: 'Níveis' })
      expect(within(levels).getAllByRole('listitem')).toHaveLength(2)
    })

    it('Then the tab bar should mark the period as the current page', async () => {
      stubCopies()

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByRole('link', { name: 'Período' })).toHaveAttribute(
        'aria-current',
        'page',
      )
    })
  })
})

describe('Given two workouts in the period, 240 and 180 points (US-F19-02)', () => {
  describe('When the athlete opens the period', () => {
    it('Then should show the ranking of the workouts in the order of points', async () => {
      stubCopies(
        testPeriod({
          ranking: [
            {
              workoutId: 'w1',
              letter: 'B',
              startedAt: '2026-11-25T13:00:00.000Z',
              points: 240,
              position: 1,
            },
            {
              workoutId: 'w2',
              letter: 'A',
              startedAt: '2026-11-23T13:00:00.000Z',
              points: 180,
              position: 2,
            },
          ],
        }),
      )

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      const ranking = await screen.findByRole('list', { name: 'Ranking dos seus treinos' })
      expect({
        heading: screen.getByRole('heading', { name: 'Ranking dos seus treinos' }) !== null,
        points: within(ranking)
          .getAllByRole('listitem')
          .map((item) => within(item).getByText(/pontos$/).textContent),
      }).toEqual({ heading: true, points: ['240 pontos', '180 pontos'] })
    })
  })
})

describe('Given two ended periods (US-F11-02)', () => {
  describe('When the athlete opens the period', () => {
    it('Then the two snapshots should show side by side, the most recent first', async () => {
      stubCopies(testPeriod({ number: 3 }), [
        frozenPeriod({ number: 3, frozenAt: null, snapshot: null }),
        frozenPeriod({ number: 2 }),
        frozenPeriod(),
      ])

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      const snapshots = await screen.findByRole('list', { name: 'Retratos' })
      expect({
        heading: screen.getByRole('heading', { level: 2, name: 'Retratos' }) !== null,
        cards: within(snapshots)
          .getAllByRole('article')
          .map((card) => card.getAttribute('aria-label')),
      }).toEqual({ heading: true, cards: ['Período 2', 'Período 1'] })
    })
  })
})

describe('Given a period with an intention and no goal measured yet', () => {
  describe('When the athlete opens the period', () => {
    it('Then should show the intention, a way to edit it and why each goal is empty', async () => {
      stubCopies(
        testPeriod({
          intention: 'Treinar três vezes por semana.',
          windows: { windowsUsed: 0, windowsMissed: 0, usedPercent: null, targetPercent: 70 },
          volume: {
            baselineVolumeG: null,
            lastWeekVolumeG: null,
            changePercent: null,
            targetPercent: 20,
          },
        }),
      )

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByText('“Treinar três vezes por semana.”')).toBeInTheDocument()
      expect([
        screen.getByRole('button', { name: 'Editar a frase' }),
        screen.getByText('Meta do período: 70 %. Nenhuma janela terminou no período.'),
        screen.getByText('Meta do período: +20 %. Aparece no fim da semana 1.'),
      ]).toHaveLength(3)
    })
  })

  describe('When the athlete taps "Editar a frase"', () => {
    it('Then should open the sheet with the intention', async () => {
      stubCopies(testPeriod({ intention: 'Treinar três vezes por semana.' }))
      render(<PeriodScreen timeZone={SAO_PAULO} />)

      fireEvent.click(await screen.findByRole('button', { name: 'Editar a frase' }))

      expect(await screen.findByRole('textbox', { name: 'Frase de intenção' })).toHaveValue(
        'Treinar três vezes por semana.',
      )
    })
  })
})

describe('Given no signal and no copy of the period', () => {
  describe('When the athlete opens the period', () => {
    it('Then should show the offline notice', async () => {
      fetchPeriodMock.mockResolvedValue({ status: 'offline' })
      fetchLevelsMock.mockResolvedValue({ status: 'offline' })
      vi.mocked(fetchPeriods).mockResolvedValue({ status: 'offline' })

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByRole('heading', { name: 'Sem conexão' })).toBeInTheDocument()
    })
  })
})

describe('Given the level 10 medal in chest and a hidden medal (US-F19-01)', () => {
  describe('When the athlete opens the period', () => {
    it('Then should show the shelf of medals, the hidden one with no name', async () => {
      stubCopies()
      fetchMedalsMock.mockResolvedValue({
        status: 'ok',
        medals: { now: testPeriod().now, medals: [LEVEL_10_IN_CHEST, HIDDEN] },
      })

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      const shelf = await screen.findByRole('list', { name: 'Medalhas' })
      expect(
        within(shelf)
          .getAllByRole('listitem')
          .map((item) => item.getAttribute('aria-label')),
      ).toEqual(['Nível 10 · Peito, conquistada', 'Medalha oculta'])
    })
  })
})

describe('Given the period the API answered a moment ago in this page', () => {
  describe('When the athlete comes back to the period', () => {
    it('Then the week should show on the first render, without a new request', async () => {
      stubCopies()
      await Promise.all([
        periodResource.refresh(),
        levelsResource.refresh(),
        periodsResource.refresh(),
        medalsResource.refresh(),
      ])

      render(<PeriodScreen timeZone={SAO_PAULO} />)

      expect({
        week: screen.queryByRole('region', { name: 'Semana do período' }) !== null,
        busy: screen.getByRole('main').getAttribute('aria-busy'),
        requests: fetchPeriodMock.mock.calls.length,
      }).toEqual({ week: true, busy: null, requests: 1 })
    })
  })
})
