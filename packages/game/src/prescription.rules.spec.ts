import { describe, expect, it } from 'vitest'
import {
  availableOneRepMaxOf,
  estimatedOneRepMaxOf,
  type OneRepMaxInput,
  oneRepMaxOf,
  oneRepMaxOfSet,
  PRESCRIPTION_CONFIG,
  prescribedLoadGOf,
  targetLoadGOf,
} from './index.ts'

describe('oneRepMaxOfSet', () => {
  const performedAt = '2026-12-18T10:00:00.000Z'

  describe('Given 100 kg for 5 reps at RPE 8', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then it is Epley with the 2 reps in reserve, rounded to the gram', () => {
        const set = { performedAt, loadG: 100000, reps: 5, rpeTenths: 80 }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBe(123333)
      })
    })
  })

  describe('Given a single rep at RPE 10', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then it is the load itself', () => {
        const set = { performedAt, loadG: 140000, reps: 1, rpeTenths: 100 }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBe(140000)
      })
    })
  })

  describe('Given a set with no RPE', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then the set counts as RPE 10', () => {
        const set = { performedAt, loadG: 100000, reps: 5, rpeTenths: null }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBe(116667)
      })
    })
  })

  describe('Given a set with more than 12 reps to failure', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then there is none', () => {
        const set = { performedAt, loadG: 40000, reps: 12, rpeTenths: 85 }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })

  describe('Given a set with exactly 12 reps to failure', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then it still counts', () => {
        const set = { performedAt, loadG: 30000, reps: 10, rpeTenths: 80 }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBe(42000)
      })
    })
  })

  describe('Given a set with no load', () => {
    describe('When the one rep max of the set is taken', () => {
      it('Then there is none', () => {
        const set = { performedAt, loadG: 0, reps: 10, rpeTenths: 80 }
        expect(oneRepMaxOfSet(set, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })
})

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

describe('estimatedOneRepMaxOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const dayMs = 86_400_000
  const hourMs = 3_600_000
  const at = (ms: number) => new Date(ms).toISOString()

  describe('Given a set from today and one from 27 days ago', () => {
    const workSets = [
      { performedAt: at(referenceMs - hourMs), loadG: 100000, reps: 5, rpeTenths: 80 },
      {
        performedAt: at(referenceMs - 27 * dayMs - hourMs),
        loadG: 100000,
        reps: 5,
        rpeTenths: null,
      },
    ]

    describe('When the estimated one rep max is taken', () => {
      it('Then today weighs 28 and 27 days ago weighs 1', () => {
        expect(estimatedOneRepMaxOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(123103)
      })
    })
  })

  describe('Given only a set from 28 days ago', () => {
    const workSets = [
      { performedAt: at(referenceMs - 28 * dayMs), loadG: 100000, reps: 5, rpeTenths: 80 },
    ]

    describe('When the estimated one rep max is taken', () => {
      it('Then the set is out of the window and there is none', () => {
        expect(estimatedOneRepMaxOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })

  describe('Given a set from the reference on', () => {
    const workSets = [
      { performedAt: at(referenceMs - hourMs), loadG: 100000, reps: 1, rpeTenths: 100 },
      { performedAt: at(referenceMs), loadG: 120000, reps: 1, rpeTenths: 100 },
    ]

    describe('When the estimated one rep max is taken', () => {
      it('Then only the sets before the reference count', () => {
        expect(estimatedOneRepMaxOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(100000)
      })
    })
  })

  describe('Given two sets of the same day that average half a gram', () => {
    const workSets = [
      { performedAt: at(referenceMs - hourMs), loadG: 100001, reps: 1, rpeTenths: 100 },
      { performedAt: at(referenceMs - 2 * hourMs), loadG: 100000, reps: 1, rpeTenths: 100 },
    ]

    describe('When the estimated one rep max is taken', () => {
      it('Then the mean is rounded half up to the gram', () => {
        expect(estimatedOneRepMaxOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(100001)
      })
    })
  })

  describe('Given only a set too far from failure', () => {
    const workSets = [
      { performedAt: at(referenceMs - hourMs), loadG: 40000, reps: 15, rpeTenths: 80 },
    ]

    describe('When the estimated one rep max is taken', () => {
      it('Then there is none', () => {
        expect(estimatedOneRepMaxOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBeNull()
      })
    })
  })
})

describe('oneRepMaxOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const take = (input: OneRepMaxInput) => oneRepMaxOf(input, referenceMs, PRESCRIPTION_CONFIG)

  describe('Given an informed one rep max and no work set', () => {
    describe('When the one rep max is taken', () => {
      it('Then it is the informed one', () => {
        expect(take({ informedG: 140000, workSets: [] })).toEqual({
          oneRepMaxG: 140000,
          source: 'informed',
          setCount: 0,
        })
      })
    })
  })

  describe('Given no informed one rep max and no work set', () => {
    describe('When the one rep max is taken', () => {
      it('Then there is none', () => {
        expect(take({ informedG: null, workSets: [] })).toBeNull()
      })
    })
  })

  describe('Given an informed one rep max and recent work sets before the reference', () => {
    const workSets = [
      { performedAt: '2026-12-18T10:00:00.000Z', loadG: 100000, reps: 5, rpeTenths: 80 },
      { performedAt: '2026-12-18T10:05:00.000Z', loadG: 100000, reps: 5, rpeTenths: 80 },
    ]

    describe('When the one rep max is taken', () => {
      it('Then the estimate by the sets wins', () => {
        expect(take({ informedG: 120000, workSets })).toEqual({
          oneRepMaxG: 123333,
          source: 'sets',
          setCount: 2,
        })
      })
    })
  })

  describe('Given an informed one rep max and only work sets out of the window', () => {
    const workSets = [
      { performedAt: '2026-11-20T10:00:00.000Z', loadG: 100000, reps: 5, rpeTenths: 80 },
    ]

    describe('When the one rep max is taken', () => {
      it('Then the informed one no longer counts and there is none', () => {
        expect(take({ informedG: 120000, workSets })).toBeNull()
      })
    })
  })

  describe('Given an informed one rep max and only work sets from the reference on', () => {
    const workSets = [
      { performedAt: '2026-12-21T10:05:00.000Z', loadG: 105000, reps: 4, rpeTenths: null },
    ]

    describe('When the one rep max is taken', () => {
      it('Then the informed one still counts', () => {
        expect(take({ informedG: 140000, workSets })?.oneRepMaxG).toBe(140000)
      })
    })
  })
})

describe('availableOneRepMaxOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')

  describe('Given work sets that estimate the one rep max', () => {
    const workSets = [
      { performedAt: '2026-12-18T10:00:00.000Z', loadG: 100000, reps: 5, rpeTenths: 80 },
    ]

    describe('When the available one rep max is taken', () => {
      it('Then it is the value of the estimate', () => {
        const input = { informedG: 140000, workSets }
        expect(availableOneRepMaxOf(input, referenceMs, PRESCRIPTION_CONFIG)).toBe(123333)
      })
    })
  })

  describe('Given no one rep max', () => {
    describe('When the available one rep max is taken', () => {
      it('Then there is none', () => {
        const input = { informedG: null, workSets: [] }
        expect(availableOneRepMaxOf(input, referenceMs, PRESCRIPTION_CONFIG)).toBeNull()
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
