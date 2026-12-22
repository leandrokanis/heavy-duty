import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { clearActiveWorkout } from '@/sync/active-workout-store'
import { createMemoryQueueStore } from '@/sync/queue-store'
import { SyncProvider } from '@/sync/sync-context'
import { createSyncQueue } from '@/sync/sync-queue'
import { PRANCHA, todayDay } from './test-today'
import type { TodayExercise } from './today.types'
import { createWorkoutFlow } from './workout-flow'
import { WorkoutScreen } from './workout-screen'

vi.mock('@/features/medals/use-medals-after-sync', () => ({
  useMedalsAfterSync: vi.fn(() => ({ medals: null, awardedNow: [], dismiss: () => {} })),
}))

// Agachamento livre 4 x 4 at RPE 7 and 75% to 80% of an informed 1RM of 140 kg.
const SQUAT: TodayExercise = {
  plannedExerciseId: 'planned-squat',
  exercise: {
    id: 'exercise-squat',
    slug: 'agachamento-livre',
    name: 'Agachamento livre',
    kind: 'reps',
  },
  sets: 4,
  targetReps: 4,
  targetSeconds: null,
  restSeconds: 180,
  plannedLoadG: 60000,
  loadG: 105000,
  loadSource: 'one_rep_max',
  muscleGroups: [{ slug: 'quadriceps', name: 'quadríceps' }],
  records: [],
  targetRpeTenths: 70,
  oneRepMaxMinPermille: 750,
  oneRepMaxMaxPermille: 800,
  oneRepMaxInput: { informedG: 140000, workSets: [] },
}

// Rosca direta 3 x 10 at RPE 9.5 with no range.
const CURL: TodayExercise = {
  ...SQUAT,
  plannedExerciseId: 'planned-curl',
  exercise: { id: 'exercise-curl', slug: 'rosca-direta', name: 'Rosca direta', kind: 'reps' },
  targetReps: 10,
  loadG: 14000,
  loadSource: 'last_workout',
  targetRpeTenths: 95,
  oneRepMaxMinPermille: null,
  oneRepMaxMaxPermille: null,
  oneRepMaxInput: { informedG: null, workSets: [] },
}

function renderWorkout(exercises: TodayExercise[]) {
  const queue = createSyncQueue({
    store: createMemoryQueueStore(),
    send: () => new Promise(() => {}),
  })
  const flow = createWorkoutFlow({
    workoutId: '0193a1b2-0000-7000-8000-000000000601',
    startedAt: '2026-11-21T18:30:00.000Z',
    programId: 'program-1',
    day: todayDay('A', null, exercises),
    windows: [],
    levels: [],
  })
  render(
    <SyncProvider queue={queue}>
      <WorkoutScreen flow={flow} onFinish={vi.fn()} />
    </SyncProvider>,
  )
  return queue
}

afterEach(async () => {
  cleanup()
  localStorage.clear()
  await clearActiveWorkout()
})

describe('Given agachamento-livre with RPE 7, the range of 75% to 80% and a 1RM of 140 kg', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows the RPE wheel at 7 with the target, the range on 140 kg and the load of 105 kg, with "Próximo" at hand', () => {
      renderWorkout([SQUAT, PRANCHA])

      expect({
        rpe: screen.getByRole('spinbutton', { name: 'RPE' }).getAttribute('aria-valuetext'),
        target: screen.getByText('alvo 7').textContent,
        range: screen.getByText('75–80% de 140 kg').textContent,
        load: screen.getByRole('spinbutton', { name: 'Carga' }).getAttribute('aria-valuetext'),
        next: screen.getByRole('button', { name: 'Próximo' }).textContent,
      }).toEqual({
        rpe: 'RPE 7',
        target: 'alvo 7',
        range: '75–80% de 140 kg',
        load: '105 quilos',
        next: 'Próximo',
      })
    })
  })

  describe('When the athlete taps "Aumentar RPE" three times', () => {
    it('Then the RPE wheel shows 8,5 and the target stays 7', () => {
      renderWorkout([SQUAT, PRANCHA])
      const raise = screen.getByRole('button', { name: 'Aumentar RPE' })

      fireEvent.click(raise)
      fireEvent.click(raise)
      fireEvent.click(raise)

      expect({
        rpe: screen.getByRole('spinbutton', { name: 'RPE' }).getAttribute('aria-valuetext'),
        target: screen.getByText('alvo 7').textContent,
      }).toEqual({ rpe: 'RPE 8,5', target: 'alvo 7' })
    })
  })
})

describe('Given rosca-direta with RPE 9.5 and no range', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the RPE wheel shows 9,5 and the set shows no range', () => {
      renderWorkout([CURL])

      expect({
        rpe: screen.getByRole('spinbutton', { name: 'RPE' }).getAttribute('aria-valuetext'),
        range: screen.queryByText(/% de /),
      }).toEqual({ rpe: 'RPE 9,5', range: null })
    })
  })
})

describe('Given rosca-direta with no range and recent sets that estimate 40 kg', () => {
  const estimatedCurl: TodayExercise = {
    ...CURL,
    oneRepMaxInput: {
      informedG: null,
      workSets: [
        { performedAt: '2026-11-18T18:30:00.000Z', loadG: 40000, reps: 1, rpeTenths: 100 },
      ],
    },
  }

  describe('When the athlete opens the first set', () => {
    it('Then the set shows "1RM estimado 40 kg"', () => {
      renderWorkout([estimatedCurl])

      expect(screen.getByText('1RM estimado 40 kg').textContent).toBe('1RM estimado 40 kg')
    })
  })
})

describe('Given agachamento-livre with only an informed 1RM', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows no estimate', () => {
      renderWorkout([SQUAT, PRANCHA])

      expect(screen.queryByText(/^1RM estimado/)).toBeNull()
    })
  })
})

describe('Given prancha with no target RPE', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the RPE wheel is empty, with no target', () => {
      renderWorkout([PRANCHA])

      expect({
        rpe: screen.getByRole('spinbutton', { name: 'RPE' }).getAttribute('aria-valuetext'),
        target: screen.queryByText(/^alvo/),
      }).toEqual({ rpe: 'vazio', target: null })
    })
  })

  describe('When the athlete taps "Diminuir RPE" once', () => {
    it('Then the RPE wheel starts from 8', () => {
      renderWorkout([PRANCHA])

      fireEvent.click(screen.getByRole('button', { name: 'Diminuir RPE' }))

      expect(screen.getByRole('spinbutton', { name: 'RPE' }).getAttribute('aria-valuetext')).toBe(
        'RPE 8',
      )
    })
  })
})

describe('Given rosca-direta recorded at the target RPE 9.5', () => {
  describe('When the athlete opens the correction, lowers the RPE two steps and taps Salvar', () => {
    it('Then the queue holds the set at RPE 9.5 and then the correction at RPE 8.5', async () => {
      const queue = renderWorkout([CURL])
      await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Próximo' })))
      fireEvent.click(screen.getByRole('button', { name: /^Corrigir última série/ }))
      const dialog = await screen.findByRole('dialog', { name: 'Corrigir última série' })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Diminuir RPE' }))
      fireEvent.click(within(dialog).getByRole('button', { name: 'Diminuir RPE' }))
      fireEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }))

      await waitFor(() =>
        expect(
          queue
            .getSnapshot()
            .pending.flatMap((item) =>
              item.kind === 'set' || item.kind === 'correction'
                ? [[item.kind, item.body.rpeTenths]]
                : [],
            ),
        ).toEqual([
          ['set', 95],
          ['correction', 85],
        ]),
      )
    })
  })
})

describe('Given agachamento-livre with the range and its last set 20 days before the start', () => {
  const comebackSquat: TodayExercise = {
    ...SQUAT,
    oneRepMaxInput: {
      informedG: null,
      workSets: [
        { performedAt: '2026-11-01T18:30:00.000Z', loadG: 140000, reps: 1, rpeTenths: 100 },
      ],
    },
  }

  describe('When the athlete opens the first set', () => {
    it('Then the set shows "Retomada", the range on 126 kg and the load of 95 kg', () => {
      renderWorkout([comebackSquat])

      expect({
        comeback: screen.getByText('Retomada').textContent,
        range: screen.getByText('75–80% de 126 kg').textContent,
        load: screen.getByRole('spinbutton', { name: 'Carga' }).getAttribute('aria-valuetext'),
      }).toEqual({ comeback: 'Retomada', range: '75–80% de 126 kg', load: '95 quilos' })
    })
  })
})

describe('Given agachamento-livre with no pause', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows no comeback', () => {
      renderWorkout([SQUAT, PRANCHA])

      expect(screen.queryByText('Retomada')).toBeNull()
    })
  })
})
