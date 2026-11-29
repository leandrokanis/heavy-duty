import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { DoneExercise } from './done-exercises'
import { DoneExercisesSummary } from './done-exercises-summary'

const WORKOUT = { programId: 'program-1', letter: 'A', startedAt: '2026-11-21T18:30:00.000Z' }

function supinoSet(setNumber: number, record = false) {
  return {
    id: `supino-${setNumber}`,
    workout: WORKOUT,
    plannedExerciseId: 'planned-supino',
    exerciseId: 'exercise-supino',
    setNumber,
    loadG: 40_000,
    reps: 10,
    performedAt: '2026-11-21T18:31:00.000Z',
    record,
  }
}

const SUPINO: DoneExercise = {
  plannedExerciseId: 'planned-supino',
  name: 'Supino reto',
  kind: 'reps',
  sets: [supinoSet(1), supinoSet(2), supinoSet(3, true)],
  volumeG: 1_200_000,
  seconds: 0,
}

const PRANCHA: DoneExercise = {
  plannedExerciseId: 'planned-prancha',
  name: 'Prancha',
  kind: 'time',
  sets: [
    {
      id: 'prancha-1',
      workout: WORKOUT,
      plannedExerciseId: 'planned-prancha',
      exerciseId: 'exercise-prancha',
      setNumber: 1,
      loadG: 0,
      seconds: 45,
      performedAt: '2026-11-21T18:40:00.000Z',
      record: false,
    },
  ],
  volumeG: 0,
  seconds: 45,
}

function itemOf(name: string) {
  const region = screen.getByRole('region', { name: 'Exercícios feitos' })
  return within(region).getByRole('heading', { level: 3, name }).closest('li') as HTMLElement
}

describe('Given supino with 3 sets of 40 kg × 10 and prancha with one set of 45 s (D110)', () => {
  describe('When the summary renders', () => {
    it('Then should be a region "Exercícios feitos" with a level 2 heading and the exercises in order', () => {
      render(<DoneExercisesSummary items={[SUPINO, PRANCHA]} />)

      const region = screen.getByRole('region', { name: 'Exercícios feitos' })
      expect({
        title: within(region).getByRole('heading', { level: 2 }).textContent,
        exercises: within(region)
          .getAllByRole('heading', { level: 3 })
          .map(({ textContent }) => textContent),
      }).toEqual({ title: 'Exercícios feitos', exercises: ['Supino reto', 'Prancha'] })
    })

    it('Then supino should list its 3 sets, the record on set 3, and the total load of 1.200 kg', () => {
      render(<DoneExercisesSummary items={[SUPINO, PRANCHA]} />)

      const item = itemOf('Supino reto')
      expect({
        sets: within(item)
          .getAllByRole('listitem')
          .map((set) => set.querySelector('.sr-only')?.textContent),
        total: within(item).getByText(/^Carga total/).textContent,
      }).toEqual({
        sets: [
          'Série 1: 40 kg, 10 repetições',
          'Série 2: 40 kg, 10 repetições',
          'Série 3: 40 kg, 10 repetições, recorde',
        ],
        total: 'Carga total · 1.200 kg',
      })
    })

    it('Then prancha should list its set in seconds and the time, with no load total (D46)', () => {
      render(<DoneExercisesSummary items={[SUPINO, PRANCHA]} />)

      const item = itemOf('Prancha')
      expect({
        sets: within(item)
          .getAllByRole('listitem')
          .map((set) => set.querySelector('.sr-only')?.textContent),
        time: within(item).getByText(/^Tempo/).textContent,
        load: within(item).queryByText(/^Carga total/),
      }).toEqual({ sets: ['Série 1: 0 kg, 45 segundos'], time: 'Tempo · 45 s', load: null })
    })
  })
})

describe('Given no exercise done', () => {
  describe('When the summary renders', () => {
    it('Then should render nothing', () => {
      const { container } = render(<DoneExercisesSummary items={[]} />)

      expect(container.innerHTML).toBe('')
    })
  })
})
