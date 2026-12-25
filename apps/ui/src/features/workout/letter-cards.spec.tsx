import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LetterCards, type LetterCardsProps } from './letter-cards'
import type { MuscleGroupLevels } from './levels.types'
import { CHEST, PRANCHA, SUPINO_RETO, TRICEPS, TRICEPS_POLIA, todayDay } from './test-today'
import type { ActivityWindows } from './windows.types'

const HOUR_MS = 3_600_000
const NOW_MS = Date.parse('2026-12-24T12:00:00.000Z')
const iso = (hours: number) => new Date(NOW_MS + hours * HOUR_MS).toISOString()

// Chest and triceps in their windows since 78 hours ago, closing in 18 hours.
const WINDOWS: ActivityWindows = {
  now: iso(0),
  groups: [CHEST, TRICEPS].map((muscleGroup) => ({
    muscleGroup,
    state: 'open',
    lastTrainedAt: iso(-102),
    opensAt: iso(-78),
    closesAt: iso(18),
  })),
}

// 3 sets of chest at level 12 and 3 of triceps at level 8: level 10.
const LEVELS: MuscleGroupLevels = {
  now: iso(0),
  groups: [
    [CHEST, 12],
    [TRICEPS, 8],
  ].map(([muscleGroup, level]) => ({
    muscleGroup: muscleGroup as typeof CHEST,
    level: level as number,
    points: 0,
    levelCost: 40,
    bestLevel: level as number,
    tier: 'gold' as const,
  })),
}

const DAYS = [
  todayDay('A', 'Superior', [SUPINO_RETO, TRICEPS_POLIA]),
  todayDay('B', null, [SUPINO_RETO]),
  todayDay('C', 'Vazio', []),
]

function renderCards(props: Partial<LetterCardsProps> = {}) {
  const onSelect = vi.fn()
  render(
    <LetterCards
      days={DAYS}
      suggestedLetter="B"
      windows={WINDOWS}
      levels={LEVELS}
      nowMs={NOW_MS}
      onSelect={onSelect}
      {...props}
    />,
  )
  return { onSelect }
}

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Given a program with the letters A, B and C, B suggested', () => {
  describe('When the cards are rendered', () => {
    it('Then each letter has a card in the order of the program, named by its letter, level and window', () => {
      renderCards()

      expect(screen.getAllByRole('button').map((card) => card.getAttribute('aria-label'))).toEqual([
        'A Superior, nível 10, em janela, fecha em 18 h',
        'B Treino B, nível 12, em janela, fecha em 18 h, Sugerida',
        'C Vazio, sem exercícios',
      ])
    })

    it('Then no card shows a muscle group', () => {
      renderCards()

      expect(screen.queryByText(/peito|tríceps/i)).toBeNull()
    })

    it('Then only the suggested card shows the label "Sugerida"', () => {
      renderCards()

      const [a, b] = screen.getAllByRole('button') as [HTMLElement, HTMLElement]
      expect({
        a: within(a).queryByText('Sugerida'),
        b: within(b).getByText('Sugerida').textContent,
      }).toEqual({ a: null, b: 'Sugerida' })
    })

    it('Then the card shows the level with its way to the next level and the time left of the window', () => {
      renderCards()

      const a = screen.getAllByRole('button')[0] as HTMLElement
      expect(
        within(a)
          .getAllByRole('progressbar')
          .map((bar) => [bar.getAttribute('aria-label'), bar.getAttribute('aria-valuenow')]),
      ).toEqual([
        ['Nível 10, 0% até o nível 11', '0'],
        ['Tempo restante da janela', '19'],
      ])
    })

    it('Then the band shows the icon of the state of the window, the one of the whole app', () => {
      renderCards()

      expect(
        screen
          .getAllByRole('button')
          .map((card) =>
            card.querySelector('[data-window-icon]')?.getAttribute('data-window-icon'),
          ),
      ).toEqual(['open', 'open', undefined])
    })

    it('Then the letter without exercises is disabled and its band reads "Sem exercícios"', () => {
      renderCards()

      const c = screen.getAllByRole('button')[2] as HTMLElement
      expect({
        disabled: c.getAttribute('aria-disabled') ?? c.getAttribute('disabled'),
        band: within(c).getByText('Sem exercícios').textContent,
      }).toEqual({ disabled: 'true', band: 'Sem exercícios' })
    })
  })

  describe('When the athlete taps the card of A', () => {
    it('Then the day A is selected', () => {
      const { onSelect } = renderCards()

      fireEvent.click(screen.getAllByRole('button')[0] as HTMLElement)

      expect(onSelect).toHaveBeenCalledWith(DAYS[0])
    })
  })
})

describe('Given no windows and no levels known on the device', () => {
  describe('When the cards are rendered', () => {
    it('Then the cards show neither the level nor the band', () => {
      renderCards({ windows: null, levels: null, days: [todayDay('A', 'Core', [PRANCHA])] })

      expect({
        name: screen.getByRole('button').getAttribute('aria-label'),
        bars: screen.queryAllByRole('progressbar').length,
      }).toEqual({ name: 'A Core', bars: 0 })
    })
  })
})

describe('Given the suggested letter B among the cards', () => {
  describe('When the cards are rendered and the clock ticks', () => {
    it('Then only the card of B is brought into view, once, and only as far as needed', () => {
      const scrolled: [string | null, unknown][] = []
      Element.prototype.scrollIntoView = vi.fn(function (this: Element, options) {
        scrolled.push([this.querySelector('button')?.getAttribute('aria-label') ?? null, options])
      })
      const { rerender } = render(
        <LetterCards
          days={DAYS}
          suggestedLetter="B"
          windows={WINDOWS}
          levels={LEVELS}
          nowMs={NOW_MS}
          onSelect={vi.fn()}
        />,
      )

      rerender(
        <LetterCards
          days={DAYS}
          suggestedLetter="B"
          windows={WINDOWS}
          levels={LEVELS}
          nowMs={NOW_MS + 60_000}
          onSelect={vi.fn()}
        />,
      )

      expect(scrolled).toEqual([
        ['B Treino B, nível 12, em janela, fecha em 18 h, Sugerida', { block: 'nearest' }],
      ])
    })
  })
})

// Records the label of each card brought into view, and lets the test resize the page.
function watchTheScreen() {
  const scrolled: (string | null)[] = []
  Element.prototype.scrollIntoView = vi.fn(function (this: Element) {
    scrolled.push(this.querySelector('button')?.getAttribute('aria-label') ?? null)
  })
  const page = { resize: () => {} }
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        page.resize = () => act(callback)
      }
      observe() {}
      disconnect() {}
    },
  )
  return { scrolled, page }
}

function cards(props: Partial<LetterCardsProps> = {}) {
  return (
    <LetterCards
      days={DAYS}
      suggestedLetter="B"
      windows={null}
      levels={null}
      nowMs={NOW_MS}
      onSelect={vi.fn()}
      {...props}
    />
  )
}

describe('Given the cards of B suggested, opened before the game arrived', () => {
  describe('When the game arrives and the page grows above the card', () => {
    it('Then the card of B is brought into view again', () => {
      const { scrolled, page } = watchTheScreen()
      const { rerender } = render(cards())

      rerender(cards({ windows: WINDOWS, levels: LEVELS }))
      page.resize()

      expect(scrolled).toEqual([
        'B Treino B, Sugerida',
        'B Treino B, nível 12, em janela, fecha em 18 h, Sugerida',
      ])
    })
  })

  describe('When the suggestion moves to C before the athlete touches the screen', () => {
    it('Then the card of C is brought into view', () => {
      const { scrolled } = watchTheScreen()
      const { rerender } = render(cards())

      rerender(cards({ suggestedLetter: 'C' }))

      expect(scrolled).toEqual(['B Treino B, Sugerida', 'C Vazio, sem exercícios, Sugerida'])
    })
  })

  describe.each(['pointerdown', 'touchstart', 'wheel', 'keydown'])(
    'When the athlete uses the screen (%s) before the page grows or the suggestion moves',
    (event) => {
      it('Then the screen is not pulled again', () => {
        const { scrolled, page } = watchTheScreen()
        const { rerender } = render(cards())

        fireEvent(window, new Event(event))
        rerender(cards({ suggestedLetter: 'C', windows: WINDOWS, levels: LEVELS }))
        page.resize()

        expect(scrolled).toEqual(['B Treino B, Sugerida'])
      })
    },
  )
})
