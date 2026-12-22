import { describe, expect, it } from 'vitest'
import {
  availableOneRepMaxOf,
  PRESCRIPTION_CONFIG,
  prescribedLoadGOf,
  targetLoadGOf,
} from './index.ts'

describe('targetLoadGOf', () => {
  describe('Given a one rep max of 140 kg', () => {
    const oneRepMaxG = 140000

    describe('When the range is 75% to 80%', () => {
      it('Then the target load is the lowest 2.5 kg step inside the range', () => {
        expect(targetLoadGOf(oneRepMaxG, 750, 800, PRESCRIPTION_CONFIG)).toBe(105000)
      })
    })

    describe('When the range is a single 80% with no 2.5 kg step inside it', () => {
      it('Then the target load is the step nearest to the middle', () => {
        expect(targetLoadGOf(oneRepMaxG, 800, 800, PRESCRIPTION_CONFIG)).toBe(112500)
      })
    })

    describe('When the range is 82.5% to 87.5%', () => {
      it('Then the lower bound is rounded up to the next step', () => {
        expect(targetLoadGOf(oneRepMaxG, 825, 875, PRESCRIPTION_CONFIG)).toBe(117500)
      })
    })
  })

  describe('Given a one rep max of 101 kg and a single 50%', () => {
    describe('When the target load is taken', () => {
      it('Then the nearest step to 50.5 kg is 50 kg', () => {
        expect(targetLoadGOf(101000, 500, 500, PRESCRIPTION_CONFIG)).toBe(50000)
      })
    })
  })
})

describe('availableOneRepMaxOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')

  describe('Given an informed one rep max and no work set', () => {
    describe('When the available one rep max is taken', () => {
      it('Then it is the informed one', () => {
        expect(availableOneRepMaxOf({ informedG: 140000, workSets: [] }, referenceMs)).toBe(140000)
      })
    })
  })

  describe('Given no informed one rep max and no work set', () => {
    describe('When the available one rep max is taken', () => {
      it('Then there is none', () => {
        expect(availableOneRepMaxOf({ informedG: null, workSets: [] }, referenceMs)).toBeNull()
      })
    })
  })

  describe('Given an informed one rep max and a work set before the reference', () => {
    const workSets = [
      { performedAt: '2026-12-18T10:00:00.000Z', loadG: 100000, reps: 5, rpeTenths: null },
    ]

    describe('When the available one rep max is taken', () => {
      it('Then the informed one no longer counts', () => {
        expect(availableOneRepMaxOf({ informedG: 140000, workSets }, referenceMs)).toBeNull()
      })
    })
  })

  describe('Given an informed one rep max and only work sets from the reference on', () => {
    const workSets = [
      { performedAt: '2026-12-21T10:05:00.000Z', loadG: 105000, reps: 4, rpeTenths: null },
    ]

    describe('When the available one rep max is taken', () => {
      it('Then the informed one still counts', () => {
        expect(availableOneRepMaxOf({ informedG: 140000, workSets }, referenceMs)).toBe(140000)
      })
    })
  })
})

describe('prescribedLoadGOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const informed = { informedG: 140000, workSets: [] }

  describe('Given the range of 75% to 80% and an informed 1RM of 140 kg', () => {
    describe('When the prescribed load is taken', () => {
      it('Then it is the target load of 105 kg', () => {
        const range = { oneRepMaxMinPermille: 750, oneRepMaxMaxPermille: 800 }
        expect(prescribedLoadGOf(range, informed, referenceMs, PRESCRIPTION_CONFIG)).toBe(105000)
      })
    })
  })

  describe('Given no range', () => {
    describe('When the prescribed load is taken', () => {
      it('Then there is none', () => {
        const range = { oneRepMaxMinPermille: null, oneRepMaxMaxPermille: null }
        expect(prescribedLoadGOf(range, informed, referenceMs, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })

  describe('Given the range and no 1RM', () => {
    describe('When the prescribed load is taken', () => {
      it('Then there is none', () => {
        const range = { oneRepMaxMinPermille: 750, oneRepMaxMaxPermille: 800 }
        const none = { informedG: null, workSets: [] }
        expect(prescribedLoadGOf(range, none, referenceMs, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })
})
