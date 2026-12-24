import { describe, expect, it } from 'vitest'
import { type GroupProgress, letterLevelOf } from './index.ts'

function progress(level: number, points = 0): GroupProgress {
  return { level, points, bestLevel: level }
}

describe('letterLevelOf', () => {
  describe('Given 9 sets of chest at level 12, 6 of shoulders at level 9 and 3 of triceps at level 6', () => {
    describe('When the level of the letter is computed', () => {
      it('Then the letter is at level 10, at the start of the way to level 11', () => {
        const exercises = [
          { sets: 9, muscleGroupSlugs: ['chest'] },
          { sets: 6, muscleGroupSlugs: ['shoulders'] },
          { sets: 3, muscleGroupSlugs: ['triceps'] },
        ]
        const levels = { chest: progress(12), shoulders: progress(9), triceps: progress(6) }

        expect(letterLevelOf(exercises, levels)).toEqual({ level: 10, progressPermille: 0 })
      })
    })
  })

  describe('Given a letter with chest at level 2 and its bar half full', () => {
    describe('When the level of the letter is computed', () => {
      it('Then the ring shows half the way to level 3', () => {
        // Level 2 costs 40 + 3 × 1 = 43 points; 21 of them fill 488 thousandths.
        const exercises = [{ sets: 3, muscleGroupSlugs: ['chest'] }]

        expect(letterLevelOf(exercises, { chest: progress(2, 21) })).toEqual({
          level: 2,
          progressPermille: 488,
        })
      })
    })
  })

  describe('Given an exercise with two primary groups and a group the levels do not list', () => {
    describe('When the level of the letter is computed', () => {
      it('Then each primary group counts the sets of the exercise, the unlisted one at level 1', () => {
        const exercises = [{ sets: 4, muscleGroupSlugs: ['chest', 'triceps'] }]

        expect(letterLevelOf(exercises, { chest: progress(9) })).toEqual({
          level: 5,
          progressPermille: 0,
        })
      })
    })
  })

  describe('Given every group of the letter at the top level', () => {
    describe('When the level of the letter is computed', () => {
      it('Then the letter is at level 20 with the ring full', () => {
        const exercises = [{ sets: 3, muscleGroupSlugs: ['chest'] }]

        expect(letterLevelOf(exercises, { chest: progress(20, 0) })).toEqual({
          level: 20,
          progressPermille: 1000,
        })
      })
    })
  })

  describe('Given a letter whose exercises have no primary group', () => {
    describe('When the level of the letter is computed', () => {
      it('Then the letter has no level', () => {
        expect(letterLevelOf([{ sets: 3, muscleGroupSlugs: [] }], {})).toBeNull()
      })
    })
  })
})
