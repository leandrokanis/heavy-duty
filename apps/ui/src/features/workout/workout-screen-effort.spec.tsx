import { cleanup, render, screen } from '@testing-library/react'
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
}

afterEach(async () => {
  cleanup()
  localStorage.clear()
  await clearActiveWorkout()
})

describe('Given agachamento-livre with RPE 7, the range of 75% to 80% and a 1RM of 140 kg', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows RPE 7, the range on 140 kg and the load of 105 kg, with "Próximo" at hand', () => {
      renderWorkout([SQUAT, PRANCHA])

      expect({
        rpe: screen.getByText('RPE 7').textContent,
        range: screen.getByText('75–80% de 140 kg').textContent,
        load: screen.getByRole('spinbutton', { name: 'Carga' }).getAttribute('aria-valuetext'),
        next: screen.getByRole('button', { name: 'Próximo' }).textContent,
      }).toEqual({
        rpe: 'RPE 7',
        range: '75–80% de 140 kg',
        load: '105 quilos',
        next: 'Próximo',
      })
    })
  })
})

describe('Given rosca-direta with RPE 9.5 and no range', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows RPE 9,5 and no range', () => {
      renderWorkout([CURL])

      expect({
        rpe: screen.queryByText('RPE 9,5')?.textContent,
        range: screen.queryByText(/% de /),
      }).toEqual({ rpe: 'RPE 9,5', range: null })
    })
  })
})

describe('Given prancha with no target RPE', () => {
  describe('When the athlete opens the first set', () => {
    it('Then the set shows no RPE', () => {
      renderWorkout([PRANCHA])

      expect(screen.queryByText(/^RPE/)).toBeNull()
    })
  })
})
