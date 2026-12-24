'use client'

import { Bell, History } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { TabBar } from '@/components/tab-bar'
import { IconButton } from '@/components/ui/icon-button'
import { IconLink } from '@/components/ui/icon-link'
import { OfflineNotice } from '@/features/auth/offline-notice'
import { SignInScreen } from '@/features/auth/sign-in-screen'
import { NoticesSheet } from '@/features/notices/notices-sheet'
import { browserPushDevice } from '@/features/notices/push-device'
import { resyncPushSubscription } from '@/features/notices/use-push-notices'
import type { CurrentPeriod } from '@/features/period/period.types'
import {
  loadActiveWorkout,
  peekActiveWorkout,
  saveActiveWorkout,
} from '@/sync/active-workout-store'
import { invalidateCopies } from '@/sync/copies'
import { levelsResource } from '@/sync/levels-cache'
import { periodResource } from '@/sync/period-cache'
import { useSyncQueue } from '@/sync/sync-context'
import { todayResource } from '@/sync/today-cache'
import { dataOf, useCachedResource } from '@/sync/use-cached-resource'
import { weekWindowsResource } from '@/sync/weekly-windows-cache'
import { windowsResource } from '@/sync/windows-cache'
import { createClientId } from './client-id'
import { GameStrip } from './game-strip'
import { LetterCards } from './letter-cards'
import type { MuscleGroupLevels } from './levels.types'
import { overallLevelViewOf } from './overall-level'
import { QueueNotices } from './queue-notices'
import { StartSheet } from './start-sheet'
import { shownStreakOf } from './streak-item'
import type { Today, TodayDay } from './today.types'
import { countOfThisWeek } from './week'
import { weekPointsOf } from './week-points-item'
import type { WeekWindows } from './weekly-windows.types'
import { suggestedLetterOf } from './window-suggestion'
import type { ActivityWindows } from './windows.types'
import {
  createWorkoutFlow,
  frozenLevelsOf,
  frozenWindowsOf,
  restoreWorkoutFlow,
  type WorkoutFlowState,
  type WorkoutSession,
} from './workout-flow'
import { frozenPeriodPointsOf } from './workout-rank'
import { WorkoutScreen } from './workout-screen'

const WINDOW_TICK_MS = 60_000

const NO_PROGRAM = 'Nenhum programa cadastrado. Monte um programa pelo Claude.'
const NO_EXERCISES = 'O programa ativo não tem exercícios. Monte o programa pelo Claude.'

function emptyStateOf(today: Today): string | null {
  if (today.program === null) return NO_PROGRAM
  if (today.days.every((day) => day.exercises.length === 0)) return NO_EXERCISES
  return null
}

// The workout in progress is read from the device on opening, so a reload or a closed app resumes it.
// The copies on the device show at once and the answers of the API replace them (ADR-021).
export function TodayScreen() {
  const queue = useSyncQueue()
  const today = useCachedResource(todayResource)
  const windows = dataOf(useCachedResource(windowsResource).state)
  const levels = dataOf(useCachedResource(levelsResource).state)
  const week = dataOf(useCachedResource(weekWindowsResource).state)
  const period = dataOf(useCachedResource(periodResource).state)
  const [nowMs, setNowMs] = useState(() => Date.now())
  const [sheetDay, setSheetDay] = useState<TodayDay | null>(null)
  const [noticesOpen, setNoticesOpen] = useState(false)
  // 'pending' until the device has answered whether a workout is in progress.
  const [flow, setFlow] = useState<WorkoutFlowState | null | 'pending'>(() => {
    const known = peekActiveWorkout(Date.now())
    return known === undefined ? 'pending' : known
  })

  // The queue sends again after each answer of the API, as it may be a session that came back.
  useEffect(
    () =>
      todayResource.subscribe((event) => {
        if (event.status === 'ok') void queue.flush()
      }),
    [queue],
  )

  // The windows count from the time they arrive.
  useEffect(() => {
    if (windows) setNowMs(Date.now())
  }, [windows])

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), WINDOW_TICK_MS)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    void resyncPushSubscription(browserPushDevice)
  }, [])

  useEffect(() => {
    loadActiveWorkout(Date.now()).then((saved) =>
      setFlow(saved ? restoreWorkoutFlow(saved, Date.now()) : null),
    )
  }, [])

  // Stable, as the workout screen hands an ended workout to it from an effect that depends on it.
  const finishWorkout = useCallback(() => {
    setFlow(null)
    todayResource.invalidate()
  }, [])

  const result = today.state
  if (flow !== null && flow !== 'pending') {
    return <WorkoutScreen flow={flow} onFinish={finishWorkout} />
  }
  if (result.status === 'offline') return <OfflineNotice onRetry={today.reload} />
  if (result.status === 'unauthenticated') {
    return (
      <SignInScreen
        onSignedIn={() => {
          void queue.flush()
          today.reload()
          invalidateCopies()
        }}
      />
    )
  }

  return (
    <>
      <main
        aria-busy={result.status === 'loading' || flow === 'pending' ? 'true' : undefined}
        className="mx-auto flex flex-1 w-full max-w-[640px] flex-col px-(--space-margin-inline) pt-(--space-12)"
      >
        <header className="flex items-center justify-between gap-(--space-12)">
          <h1 className="m-0 font-(--font-weight-bold) text-(length:--font-size-large-title) leading-(--font-leading-tight) tracking-(--font-tracking-tight)">
            Heavy Duty
          </h1>
          <div className="flex items-center gap-(--space-8)">
            <IconButton icon={Bell} aria-label="Avisos" onClick={() => setNoticesOpen(true)} />
            <IconLink href="/historico" icon={History} aria-label="Histórico" />
          </div>
        </header>
        <QueueNotices align="start" className="mt-(--space-16)" />
        <div className="mt-(--space-24)">
          {result.status === 'ok' ? (
            <TodayContent
              today={result.data}
              windows={windows}
              levels={levels}
              week={week}
              period={period}
              nowMs={nowMs}
              onSelect={(day) => {
                if (day.exercises.length > 0) setSheetDay(day)
              }}
            />
          ) : (
            <LetterCardsSkeleton />
          )}
        </div>
        <NoticesSheet open={noticesOpen} onClose={() => setNoticesOpen(false)} />
        <StartSheet
          day={sheetDay}
          onClose={() => setSheetDay(null)}
          onStart={(day) => {
            setSheetDay(null)
            if (result.status === 'ok' && result.data.program) {
              const session = startSession(result.data.program.id, day, {
                windows,
                levels,
                period,
              })
              const started = createWorkoutFlow(session)
              void saveActiveWorkout(started, Date.now())
              setFlow(started)
            }
          }}
        />
      </main>
      <TabBar current="today" />
    </>
  )
}

type GameCopies = {
  windows: ActivityWindows | null
  levels: MuscleGroupLevels | null
  period: CurrentPeriod | null
}

// The workout id and start are born on the phone at "Começar"; the API creates the workout with the
// first set. The windows, the levels and the ranking of the period on screen, from the API or the
// copy on the device, freeze here (D56, ADR-034).
function startSession(
  programId: string,
  day: TodayDay,
  { windows, levels, period }: GameCopies,
): WorkoutSession {
  const nowMs = Date.now()
  return {
    workoutId: createClientId(nowMs),
    startedAt: new Date(nowMs).toISOString(),
    programId,
    day,
    windows: frozenWindowsOf(windows),
    levels: frozenLevelsOf(levels),
    periodPoints: frozenPeriodPointsOf(period, nowMs),
  }
}

type TodayContentProps = {
  today: Today
  windows: ActivityWindows | null
  levels: MuscleGroupLevels | null
  week: WeekWindows | null
  period: CurrentPeriod | null
  nowMs: number
  onSelect: (day: TodayDay) => void
}

function TodayContent({
  today,
  windows,
  levels,
  week,
  period,
  nowMs,
  onSelect,
}: TodayContentProps) {
  const emptyState = emptyStateOf(today)
  if (emptyState) {
    return (
      <p className="m-0 rounded-(--radius-card) bg-(--color-background-grouped) px-(--space-20) py-(--space-24) text-center text-(--color-label-secondary)">
        {emptyState}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-(--space-16)">
      <GameStrip
        overallLevel={overallLevelViewOf(today, levels)}
        week={countOfThisWeek(week, nowMs)}
        streak={shownStreakOf(period)}
        weekPoints={weekPointsOf(period, nowMs)}
      />
      <LetterCards
        days={today.days}
        suggestedLetter={suggestedLetterOf(today, windows, levels, nowMs)}
        windows={windows}
        levels={levels}
        nowMs={nowMs}
        onSelect={onSelect}
      />
    </div>
  )
}

function LetterCardsSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-(--space-12)">
      {['first', 'second', 'third'].map((card) => (
        <div
          key={card}
          className="flex flex-col gap-(--space-12) rounded-(--radius-card) border-2 border-transparent bg-(--color-background-grouped) p-(--space-16)"
        >
          <div className="flex items-center gap-(--space-16)">
            <span className="size-14 shrink-0 rounded-(--radius-circle) bg-(--color-fill)" />
            <span className="h-[14px] w-2/5 rounded-(--radius-capsule) bg-(--color-fill)" />
          </div>
          <span className="h-[12px] w-3/5 rounded-(--radius-capsule) bg-(--color-fill)" />
        </div>
      ))}
    </div>
  )
}
