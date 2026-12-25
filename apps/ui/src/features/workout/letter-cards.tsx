'use client'

import { GAME_CONFIG } from '@heavy-duty/game'
import { useEffect, useRef } from 'react'
import { MotionButton } from '@/components/ui/motion-button'
import { type LetterLevelView, letterLevelViewOf, letterWindowViewOf } from './letter-card'
import { LevelRing } from './level-ring'
import type { MuscleGroupLevels } from './levels.types'
import type { TodayDay } from './today.types'
import { WindowBand } from './window-band'
import type { ActivityWindows, WindowState } from './windows.types'

export type LetterCardsProps = {
  days: TodayDay[]
  suggestedLetter: string | null
  windows: ActivityWindows | null
  levels: MuscleGroupLevels | null
  nowMs: number
  onSelect: (day: TodayDay) => void
}

const SPOKEN_STATE: Record<WindowState, string | null> = {
  open: 'em janela',
  resting: 'descansando',
  cooling: 'esfriando',
  none: null,
}

const NO_EXERCISES = 'Sem exercícios'

function levelLabelOf({ level, progressPercent }: LetterLevelView): string {
  if (level >= GAME_CONFIG.maxLevel) return `Nível ${level}, máximo`
  return `Nível ${level}, ${progressPercent}% até o nível ${level + 1}`
}

// What counts as the athlete using the screen: touch, mouse, scroll wheel or keyboard.
const ATHLETE_INPUT = ['pointerdown', 'touchstart', 'wheel', 'keydown'] as const

// Room under the card for the floating tab bar (88 px with its gap) and a margin, as TabBar keeps.
const ABOVE_TAB_BAR = 'scroll-mb-[calc(88px+var(--space-16)+env(safe-area-inset-bottom))]'

const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1)

// One card per letter, in the order of the program; nothing per muscle group (D115). The suggested
// letter stays in its place, with the outline and the label "Sugerida" (D113).
export function LetterCards({
  days,
  suggestedLetter,
  windows,
  levels,
  nowMs,
  onSelect,
}: LetterCardsProps) {
  const suggestedRef = useRef<HTMLLIElement>(null)
  const touched = useRef(false)

  // The game strip, the levels and the windows arrive after the cards and push the suggested card
  // down, so the screen keeps it whole in view until the athlete first uses the screen; from then
  // on, nothing pulls the screen again.
  useEffect(() => {
    const keepInView = () => {
      if (!touched.current) suggestedRef.current?.scrollIntoView({ block: 'nearest' })
    }
    const release = () => {
      touched.current = true
    }
    for (const event of ATHLETE_INPUT) window.addEventListener(event, release, { passive: true })
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(keepInView)
    observer?.observe(document.body)
    return () => {
      for (const event of ATHLETE_INPUT) window.removeEventListener(event, release)
      observer?.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!touched.current && suggestedLetter !== null) {
      suggestedRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [suggestedLetter])

  return (
    <ul className="m-0 flex list-none flex-col gap-(--space-12) p-0">
      {days.map((day) => {
        const empty = day.exercises.length === 0
        const suggested = day.letter === suggestedLetter
        const title = day.label ?? `Treino ${day.letter}`
        const level = empty ? null : letterLevelViewOf(day, levels)
        const window = empty ? null : letterWindowViewOf(day, windows, nowMs)
        const spoken = [
          `${day.letter} ${title}`,
          level ? `nível ${level.level}` : null,
          window ? SPOKEN_STATE[window.state] : null,
          window ? lowerFirst(window.text) : null,
          empty ? lowerFirst(NO_EXERCISES) : null,
          suggested ? 'Sugerida' : null,
        ]
        return (
          <li key={day.letter} ref={suggested ? suggestedRef : undefined} className={ABOVE_TAB_BAR}>
            <MotionButton
              tapScale={1}
              aria-label={spoken.filter(Boolean).join(', ')}
              data-suggested={suggested ? '' : undefined}
              className="flex w-full cursor-pointer select-none flex-col gap-(--space-12) rounded-(--radius-card) border-2 border-transparent bg-(--color-background-grouped) p-(--space-16) text-left text-(--color-label) transition-colors duration-(--duration-fast) data-disabled:opacity-45 data-pressed:bg-(--color-fill) data-[suggested]:border-(--color-accent)"
              disabled={empty}
              focusableWhenDisabled
              onClick={() => onSelect(day)}
            >
              <span className="flex w-full items-center gap-(--space-16)">
                <LevelRing letter={day.letter} progressPercent={level?.progressPercent ?? null} />
                <span className="flex min-w-0 flex-1 flex-col gap-(--space-4)">
                  <span className="truncate font-(--font-weight-semibold) text-(length:--font-size-headline)">
                    {title}
                  </span>
                  {level ? (
                    <span
                      role="progressbar"
                      aria-label={levelLabelOf(level)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={level.progressPercent}
                      className="font-(--font-weight-semibold) text-(--color-label-secondary) text-(length:--font-size-footnote) tabular-nums"
                    >
                      Nível {level.level}
                    </span>
                  ) : null}
                </span>
                {suggested ? (
                  <span className="shrink-0 rounded-(--radius-capsule) bg-(--color-accent-soft) px-(--space-12) py-(--space-4) font-(--font-weight-semibold) text-(--color-accent) text-(length:--font-size-footnote)">
                    Sugerida
                  </span>
                ) : null}
              </span>
              {empty ? (
                <span className="font-(--font-weight-semibold) text-(--color-label-secondary) text-(length:--font-size-footnote)">
                  {NO_EXERCISES}
                </span>
              ) : window ? (
                <WindowBand {...window} />
              ) : null}
            </MotionButton>
          </li>
        )
      })}
    </ul>
  )
}
