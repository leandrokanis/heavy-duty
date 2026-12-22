import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearActiveWorkout } from '@/sync/active-workout-store'
import { createMemoryQueueStore } from '@/sync/queue-store'
import { SyncProvider } from '@/sync/sync-context'
import { createSyncQueue, type SyncQueue } from '@/sync/sync-queue'
import { PRANCHA, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import { createWorkoutFlow } from './workout-flow'
import { WorkoutScreen } from './workout-screen'

vi.mock('@/features/medals/use-medals-after-sync', () => ({
  useMedalsAfterSync: vi.fn(() => ({ medals: null, awardedNow: [], dismiss: () => {} })),
}))

const T0 = Date.UTC(2026, 10, 21, 18, 31, 5)

// Agachamento livre at RPE 7 with 2 warm-up sets and 1 work set of 5 reps at 100 kg.
const SQUAT: TodayExercise = {
  plannedExerciseId: 'planned-squat',
  exercise: {
    id: 'exercise-squat',
    slug: 'agachamento-livre',
    name: 'Agachamento livre',
    kind: 'reps',
  },
  sets: 1,
  targetReps: 5,
  targetSeconds: null,
  restSeconds: 180,
  plannedLoadG: 100000,
  loadG: 100000,
  loadSource: 'program',
  muscleGroups: [{ slug: 'quadriceps', name: 'quadríceps' }],
  records: [],
  targetRpeTenths: 70,
  warmupSets: 2,
  lastWarmups: [],
}

function renderWorkout(onFinish = vi.fn()): { queue: SyncQueue } {
  const queue = createSyncQueue({
    store: createMemoryQueueStore(),
    send: async () => ({ status: 'retry' }),
  })
  const flow = createWorkoutFlow({
    workoutId: '0193a1b2-0000-7000-8000-000000000601',
    startedAt: '2026-11-21T18:30:00.000Z',
    programId: 'program-1',
    day: todayDay('A', null, [SQUAT, PRANCHA]),
    windows: [],
    levels: [],
  })
  render(
    <SyncProvider queue={queue}>
      <WorkoutScreen flow={flow} onFinish={onFinish} />
    </SyncProvider>,
  )
  return { queue }
}

// Taps "Próximo" and lets a second pass, past the double-tap guard.
async function tapNext() {
  await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Próximo' })))
  await act(async () => vi.advanceTimersByTime(1000))
}

function queuedKinds(queue: SyncQueue): string[] {
  return queue.getSnapshot().pending.map(({ kind }) => kind)
}

afterEach(async () => {
  cleanup()
  vi.useRealTimers()
  localStorage.clear()
  await clearActiveWorkout()
})

describe('Given agachamento-livre at RPE 7 with 2 warm-up sets and 1 work set', () => {
  describe('When the athlete opens the exercise', () => {
    it('Then the screen shows "Aquecimento 1 de 2" at 0 kg, with no RPE', () => {
      vi.useFakeTimers({ now: T0 })
      renderWorkout()

      expect({
        warmup: screen.queryByText('Aquecimento 1 de 2')?.textContent,
        load: screen.getByRole('spinbutton', { name: 'Carga' }).getAttribute('aria-valuetext'),
        rpe: screen.queryByRole('spinbutton', { name: 'RPE' }),
      }).toEqual({ warmup: 'Aquecimento 1 de 2', load: '0 quilos', rpe: null })
    })
  })

  describe('When the athlete taps "Próximo" on warm-up 1 of 2', () => {
    it('Then the screen shows "Aquecimento 2 de 2" with no rest, and the warm-up set waits in the queue', async () => {
      vi.useFakeTimers({ now: T0 })
      const { queue } = renderWorkout()

      await tapNext()

      expect({
        warmup: screen.queryByText('Aquecimento 2 de 2')?.textContent,
        rest: screen.queryByRole('timer', { name: 'Descanso' }),
        queued: queuedKinds(queue),
        announcement: screen.getByRole('status').textContent,
      }).toEqual({
        warmup: 'Aquecimento 2 de 2',
        rest: null,
        queued: ['warmup'],
        announcement: 'Aquecimento 1 de 2 registrado. Aquecimento 2 de 2',
      })
    })
  })

  describe('When the athlete taps "Próximo" on warm-up 2 of 2', () => {
    it('Then the screen shows the work set, with its RPE and no warm-up label', async () => {
      vi.useFakeTimers({ now: T0 })
      renderWorkout()

      await tapNext()
      await tapNext()

      expect({
        warmup: screen.queryByText(/^Aquecimento \d de \d$/),
        rpe: screen.queryByRole('spinbutton', { name: 'RPE' }) !== null,
        announcement: screen.getByRole('status').textContent,
      }).toEqual({
        warmup: null,
        rpe: true,
        announcement: 'Aquecimento 2 de 2 registrado. Série 1 de 1',
      })
    })
  })

  describe('When the athlete opens the sequence of the workout', () => {
    it('Then agachamento-livre shows its work set and, apart, its 2 warm-up sets', async () => {
      vi.useFakeTimers({ now: T0 })
      renderWorkout()

      fireEvent.click(screen.getByRole('button', { name: /^Sequência do treino/ }))
      await act(async () => {})

      expect(within(screen.getByRole('dialog')).queryByText('+ 2 aquecimentos')).not.toBeNull()
    })
  })

  describe('When the athlete ends the workout after only warming up', () => {
    it('Then the warm-up sets leave the queue and only the discard of the workout stays', async () => {
      vi.useFakeTimers({ now: T0 })
      const onFinish = vi.fn()
      const { queue } = renderWorkout(onFinish)
      await tapNext()
      await tapNext()

      fireEvent.click(screen.getByRole('button', { name: /^Sequência do treino/ }))
      await act(async () => {})
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Encerrar' }))
      await act(async () => {})
      await act(async () => {
        fireEvent.click(
          within(screen.getByRole('dialog')).getByRole('button', { name: 'Encerrar' }),
        )
      })

      expect({ queued: queuedKinds(queue), finished: onFinish.mock.calls.length }).toEqual({
        queued: ['discard'],
        finished: 1,
      })
    })
  })
})
