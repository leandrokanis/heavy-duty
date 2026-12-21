import 'fake-indexeddb/auto'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchCurrentPeriod } from '@/features/period/period-client'
import { testPeriod } from '@/features/period/test-period'
import { fetchLevels } from '@/features/workout/levels-client'
import { SUPINO_RETO, todayBody, todayDay } from '@/features/workout/test-today'
import { fetchToday } from '@/features/workout/today-client'
import { fetchWindows } from '@/features/workout/windows-client'
import { clearCopies } from '@/sync/copies'
import { levelsResource } from '@/sync/levels-cache'
import { periodResource } from '@/sync/period-cache'
import { todayResource } from '@/sync/today-cache'
import { windowsResource } from '@/sync/windows-cache'
import { BodyMapScreen } from './body-map-screen'
import { groupLevel, groupWindow, NOW_MS, SAO_PAULO } from './test-body-map'

vi.mock('@/features/workout/windows-client', () => ({ fetchWindows: vi.fn() }))
vi.mock('@/features/workout/levels-client', () => ({ fetchLevels: vi.fn() }))
vi.mock('@/features/workout/today-client', () => ({ fetchToday: vi.fn() }))
vi.mock('@/features/period/period-client', () => ({ fetchCurrentPeriod: vi.fn() }))
vi.mock('@simplewebauthn/browser', () => ({
  browserSupportsWebAuthn: () => true,
  startAuthentication: vi.fn(),
}))

// The clients are the boundary with the API; the copies on the device are real (fake-indexeddb).
const fetchWindowsMock = vi.mocked(fetchWindows)
const fetchLevelsMock = vi.mocked(fetchLevels)
const fetchTodayMock = vi.mocked(fetchToday)
const fetchPeriodMock = vi.mocked(fetchCurrentPeriod)

const WINDOWS = {
  now: new Date(NOW_MS).toISOString(),
  groups: [
    groupWindow('chest', { opensIn: -20, closesIn: 83 }),
    groupWindow('back', { opensIn: 0.5, closesIn: 120 }),
    groupWindow('calves', null),
  ],
}

function stubCopies() {
  fetchWindowsMock.mockResolvedValue({ status: 'ok', windows: WINDOWS })
  fetchLevelsMock.mockResolvedValue({
    status: 'ok',
    levels: { now: WINDOWS.now, groups: [groupLevel('chest'), groupLevel('back')] },
  })
  fetchTodayMock.mockResolvedValue({
    status: 'ok',
    today: todayBody([
      todayDay('A', null, [
        {
          ...SUPINO_RETO,
          muscleGroups: [
            { slug: 'chest', name: 'peito' },
            { slug: 'back', name: 'costas' },
          ],
        },
      ]),
    ]),
  })
}

beforeEach(() => {
  fetchPeriodMock.mockResolvedValue({ status: 'offline' })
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

describe('Given the copies of the windows, the levels and the workout of the day on the device', () => {
  describe('When the athlete opens the map', () => {
    it('Then should show the title, the tab bar on Mapa, the legend and a row per group', async () => {
      stubCopies()

      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByRole('heading', { level: 1, name: 'Mapa' })).toBeInTheDocument()
      await screen.findByRole('list', { name: 'Legenda' })
      expect({
        back: screen.queryByRole('link', { name: 'Voltar ao treino do dia' }),
        tab: screen.getByRole('link', { name: 'Mapa' }).getAttribute('aria-current'),
        legend: within(screen.getByRole('list', { name: 'Legenda' }))
          .getAllByRole('listitem')
          .map((item) => item.textContent),
        rows: within(screen.getByRole('list', { name: 'Grupos musculares' }))
          .getAllByRole('button')
          .map((row) => row.getAttribute('aria-label')),
      }).toEqual({
        back: null,
        tab: 'page',
        legend: ['Janela aberta', 'Descansando', 'Esfriando'],
        rows: [
          'Peito, Janela aberta · fecha qui 20h, nível 6',
          'Costas, Descansando · abre hoje 9h30, nível 6',
          'Panturrilhas, Fora do programa',
        ],
      })
    })

    it('Then the tap on a row should open the detail of the group', async () => {
      stubCopies()
      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      fireEvent.click(await screen.findByRole('button', { name: /^Peito/ }))

      expect(await screen.findByRole('dialog', { name: 'Peito' })).toBeInTheDocument()
    })
  })

  describe('When the copy of the period is also on the device and the athlete opens the chest', () => {
    it('Then the detail should show the progress of the chest in the period', async () => {
      stubCopies()
      const period = testPeriod()
      fetchPeriodMock.mockResolvedValue({
        status: 'ok',
        period: {
          ...period,
          groups: period.groups.map((group) =>
            group.muscleGroup.slug === 'chest'
              ? { ...group, windowsUsed: 3, windowsMissed: 1, usedPercent: 75 }
              : group,
          ),
        },
      })
      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      fireEvent.click(await screen.findByRole('button', { name: /^Peito/ }))

      const dialog = await screen.findByRole('dialog', { name: 'Peito' })
      expect(within(dialog).getByText('Progresso no período').nextElementSibling).toHaveTextContent(
        '75 %',
      )
    })
  })

  describe('When a minute passes and the window of the back opens', () => {
    it('Then the row should follow the clock without a new reading', async () => {
      stubCopies()
      render(<BodyMapScreen timeZone={SAO_PAULO} />)
      await screen.findByRole('button', { name: /^Costas, Descansando/ })

      act(() => {
        vi.advanceTimersByTime(31 * 60_000)
      })

      expect(screen.getByRole('button', { name: /^Costas/ })).toHaveAttribute(
        'aria-label',
        'Costas, Janela aberta · fecha sáb 9h, nível 6',
      )
      expect(fetchWindowsMock).toHaveBeenCalledTimes(1)
    })
  })
})

describe('Given no access session', () => {
  describe('When the athlete opens the map', () => {
    it('Then should show the sign in', async () => {
      fetchWindowsMock.mockResolvedValue({ status: 'unauthenticated' })
      fetchLevelsMock.mockResolvedValue({ status: 'unauthenticated' })
      fetchTodayMock.mockResolvedValue({ status: 'unauthenticated' })

      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    })
  })
})

describe('Given no connection and no copy of the windows or the levels', () => {
  describe('When the athlete opens the map and taps "Tentar de novo"', () => {
    it('Then should show "Sem conexão" with the way home and read the copies again', async () => {
      fetchWindowsMock.mockResolvedValue({ status: 'offline' })
      fetchLevelsMock.mockResolvedValue({ status: 'offline' })
      fetchTodayMock.mockResolvedValue({ status: 'offline' })
      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      fireEvent.click(await screen.findByRole('button', { name: 'Tentar de novo' }))

      await waitFor(() => expect(fetchWindowsMock).toHaveBeenCalledTimes(2))
      expect({
        offline: screen.getByRole('heading', { name: 'Sem conexão' }) !== null,
        home: screen.getByRole('button', { name: 'Voltar ao treino do dia' }) !== null,
      }).toEqual({ offline: true, home: true })
    })
  })
})

describe('Given the map the API answered a moment ago in this page', () => {
  describe('When the athlete comes back to the map', () => {
    it('Then the groups should show on the first render, without a new request', async () => {
      stubCopies()
      await Promise.all([
        windowsResource.refresh(),
        levelsResource.refresh(),
        todayResource.refresh(),
        periodResource.refresh(),
      ])

      render(<BodyMapScreen timeZone={SAO_PAULO} />)

      expect({
        rows: screen.queryAllByRole('button', { name: /^Peito/ }).length,
        busy: screen.getByRole('main').getAttribute('aria-busy'),
        requests: fetchWindowsMock.mock.calls.length,
      }).toEqual({ rows: 1, busy: null, requests: 1 })
    })
  })
})
