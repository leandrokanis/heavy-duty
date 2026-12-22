import { describe, expect, it } from 'vitest'
import {
  givenWorkedAndWarmupOnlyWorkouts,
  WORKED_WORKOUT_ID,
} from '../../test/warmup-only-workout.js'
import { listMedalWorkouts } from './medal.repository.js'

describe('Given a workout with a work set and a workout with only a warm-up set (D-97-02)', () => {
  describe('When the medals read the workouts', () => {
    it('Then they read only the workout with a work set', async () => {
      const { db } = await givenWorkedAndWarmupOnlyWorkouts()

      expect(listMedalWorkouts(db).map(({ id }) => id)).toEqual([WORKED_WORKOUT_ID])
    })
  })
})
