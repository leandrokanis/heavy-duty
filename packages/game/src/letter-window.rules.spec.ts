import { describe, expect, it } from 'vitest'
import { type GroupWindowBounds, letterWindowOf } from './index.ts'

const HOUR_MS = 60 * 60 * 1000
const NOW_MS = Date.parse('2026-12-24T12:00:00.000Z')

const at = (hours: number) => NOW_MS + hours * HOUR_MS
const iso = (hours: number) => new Date(at(hours)).toISOString()

// A window from a workout some hours from now (negative is in the past), as the API sends it.
function windowOf(trainedInHours: number, opensInHours: number, closesInHours: number) {
  return {
    lastTrainedAt: iso(trainedInHours),
    opensAt: iso(opensInHours),
    closesAt: iso(closesInHours),
  }
}

const NEVER_TRAINED: GroupWindowBounds = { lastTrainedAt: null, opensAt: null, closesAt: null }

describe('letterWindowOf', () => {
  describe('Given two of the three groups of the letter in their windows and one resting', () => {
    const windows = {
      chest: windowOf(-50, -26, 70),
      shoulders: windowOf(-50, -24, 18),
      triceps: windowOf(-1, 24, 119),
    }

    describe('When the window of the letter is read', () => {
      it('Then it is open since the second opening and closes at the second closing', () => {
        expect(letterWindowOf(['chest', 'shoulders', 'triceps'], windows, NOW_MS)).toEqual({
          state: 'open',
          restStartMs: at(-50),
          opensAtMs: at(-24),
          closesAtMs: at(70),
        })
      })
    })
  })

  describe('Given two of the three groups trained an hour ago and one in its window', () => {
    const windows = {
      chest: windowOf(-1, 5, 119),
      shoulders: windowOf(-1, 6, 119),
      triceps: windowOf(-50, -26, 70),
    }

    describe('When the window of the letter is read', () => {
      it('Then it rests until the second opening, since the second last workout', () => {
        expect(letterWindowOf(['chest', 'shoulders', 'triceps'], windows, NOW_MS)).toEqual({
          state: 'resting',
          restStartMs: at(-1),
          opensAtMs: at(5),
          closesAtMs: at(119),
        })
      })
    })
  })

  describe('Given two of the three groups closed two days ago', () => {
    const windows = {
      chest: windowOf(-168, -144, -48),
      shoulders: windowOf(-170, -146, -50),
      triceps: windowOf(-1, 24, 119),
    }

    describe('When the window of the letter is read', () => {
      it('Then it is cooling since the second closing', () => {
        expect(letterWindowOf(['chest', 'shoulders', 'triceps'], windows, NOW_MS)).toMatchObject({
          state: 'cooling',
          closesAtMs: at(-48),
        })
      })
    })
  })

  describe('Given a letter with four groups and only two of them in their windows', () => {
    const windows = {
      chest: windowOf(-50, -26, 70),
      shoulders: windowOf(-50, -26, 70),
      triceps: windowOf(-1, 5, 119),
      abs: windowOf(-1, 5, 119),
    }

    describe('When the window of the letter is read', () => {
      it('Then half is not a majority and the letter still rests', () => {
        expect(
          letterWindowOf(['chest', 'shoulders', 'triceps', 'abs'], windows, NOW_MS).state,
        ).toBe('resting')
      })
    })
  })

  describe('Given a letter whose groups were mostly never trained', () => {
    const windows = { chest: windowOf(-50, -26, 70), shoulders: NEVER_TRAINED }

    describe('When the window of the letter is read', () => {
      it('Then the letter has no window', () => {
        expect(letterWindowOf(['chest', 'shoulders', 'triceps'], windows, NOW_MS)).toEqual({
          state: 'none',
        })
      })
    })
  })

  describe('Given a group listed twice in the letter', () => {
    const windows = { chest: windowOf(-50, -26, 70), triceps: NEVER_TRAINED }

    describe('When the window of the letter is read', () => {
      it('Then the group counts once', () => {
        expect(letterWindowOf(['chest', 'chest', 'triceps'], windows, NOW_MS).state).toBe('none')
      })
    })
  })
})
