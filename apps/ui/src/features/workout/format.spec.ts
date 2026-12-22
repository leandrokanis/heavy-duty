import { describe, expect, it } from 'vitest'
import {
  formatDurationMinutes,
  formatElapsedClock,
  formatEstimatedOneRepMax,
  formatLoadKg,
  formatOneRepMaxRange,
  formatRestClock,
  formatSetShort,
  formatVolumeKg,
} from './format'

describe('Given a load in grams', () => {
  describe('When it is formatted in kg', () => {
    it.each([
      [40000, '40'],
      [42500, '42,5'],
      [41250, '41,25'],
      [0, '0'],
    ])('Then %i g should read %s', (loadG, expected) => {
      expect(formatLoadKg(loadG)).toBe(expected)
    })
  })
})

describe('Given a duration in seconds', () => {
  describe('When it is formatted in minutes', () => {
    it.each([
      [675, '11 min'],
      [20, '1 min'],
    ])('Then %i s should read %s', (seconds, expected) => {
      expect(formatDurationMinutes(seconds)).toBe(expected)
    })
  })
})

describe('Given the rest left in seconds', () => {
  describe('When it is formatted as a clock', () => {
    it.each([
      [90, '1:30'],
      [5, '0:05'],
      [0, '0:00'],
    ])('Then %i s should read %s', (seconds, expected) => {
      expect(formatRestClock(seconds)).toBe(expected)
    })
  })
})

describe('Given a recorded set', () => {
  describe('When it is formatted in the short form of the screen', () => {
    it.each([
      [{ loadG: 42500, reps: 10 }, '42,5 kg · 10 rep'],
      [{ loadG: 0, seconds: 45 }, '0 kg · 45 s'],
    ])('Then %j should read %s', (set, expected) => {
      expect(formatSetShort(set)).toBe(expected)
    })
  })
})

describe('Given the time since the start of the workout in ms', () => {
  describe('When it is formatted as the clock of the top', () => {
    it.each([
      [0, '0:00'],
      [999, '0:00'],
      [65_000, '1:05'],
      [3_599_999, '59:59'],
      [3_600_000, '1:00:00'],
      [3_723_000, '1:02:03'],
      [-5_000, '0:00'],
    ])('Then %i ms should read %s', (elapsedMs, expected) => {
      expect(formatElapsedClock(elapsedMs)).toBe(expected)
    })
  })
})

describe('Given a volume in grams (US-F03-10)', () => {
  describe.each([
    { volumeG: 1_200_000, text: '1.200' },
    { volumeG: 127_500, text: '127,5' },
    { volumeG: 12_345_500, text: '12.345,5' },
    { volumeG: 0, text: '0' },
  ])('When $volumeG g is formatted', ({ volumeG, text }) => {
    it(`Then should read "${text}"`, () => {
      expect(formatVolumeKg(volumeG)).toBe(text)
    })
  })
})

describe('Given an estimated one rep max in grams', () => {
  describe('When it is formatted', () => {
    it.each([
      [140000, '1RM estimado 140 kg'],
      [123333, '1RM estimado 123,3 kg'],
      [118950, '1RM estimado 119 kg'],
    ])('Then %i g should read %s, to the nearest 100 g', (oneRepMaxG, expected) => {
      expect(formatEstimatedOneRepMax(oneRepMaxG)).toBe(expected)
    })
  })

  describe('When the range of 75% to 80% on it is formatted', () => {
    it('Then the one rep max reads to the nearest 100 g', () => {
      expect(formatOneRepMaxRange(750, 800, 123333)).toBe('75–80% de 123,3 kg')
    })
  })
})
