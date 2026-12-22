import { describe, expect, it } from 'vitest'
import {
  givenWorkedAndWarmupOnlyWorkouts,
  WORKED_WORKOUT_ID,
} from '../../test/warmup-only-workout.js'
import { listWorkoutsStartedBetween } from './period.repository.js'

describe('Given a workout with a work set and a workout with only a warm-up set (D-97-02)', () => {
  describe('When the ranking, the snapshot and the weekly digest read the workouts of the week', () => {
    it('Then they read only the workout with a work set', async () => {
      const { db } = await givenWorkedAndWarmupOnlyWorkouts()

      const listed = listWorkoutsStartedBetween(
        db,
        '2026-11-16T03:00:00.000Z',
        '2026-11-23T03:00:00.000Z',
      )

      expect(listed.map(({ id }) => id)).toEqual([WORKED_WORKOUT_ID])
    })
  })
})
