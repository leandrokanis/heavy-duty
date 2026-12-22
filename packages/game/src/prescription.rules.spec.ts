import { describe, expect, it } from 'vitest'
import {
  availableOneRepMaxOf,
  comebackLoadGOf,
  comebackOneRepMaxOf,
  estimatedOneRepMaxOf,
  isComebackOf,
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

describe('isComebackOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const dayMs = 86_400_000
  const setAt = (ms: number) => ({
    performedAt: new Date(ms).toISOString(),
    loadG: 100000,
    reps: 5,
    rpeTenths: 80,
  })

  describe('Given the last work set 15 days before the start', () => {
    describe('When the comeback is checked', () => {
      it('Then it is a comeback', () => {
        const workSets = [setAt(referenceMs - 20 * dayMs), setAt(referenceMs - 15 * dayMs)]
        expect(isComebackOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(true)
      })
    })
  })

  describe('Given the last work set exactly 14 days before the start', () => {
    describe('When the comeback is checked', () => {
      it('Then it is not a comeback', () => {
        const workSets = [setAt(referenceMs - 14 * dayMs)]
        expect(isComebackOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(false)
      })
    })
  })

  describe('Given no work set in the history', () => {
    describe('When the comeback is checked', () => {
      it('Then it is not a comeback', () => {
        expect(isComebackOf([], referenceMs, PRESCRIPTION_CONFIG)).toBe(false)
      })
    })
  })

  describe('Given the last work set 15 days before the start and a set of the workout itself', () => {
    describe('When the comeback is checked', () => {
      it('Then the set of the workout itself does not count and it is a comeback', () => {
        const workSets = [setAt(referenceMs - 15 * dayMs), setAt(referenceMs + 60_000)]
        expect(isComebackOf(workSets, referenceMs, PRESCRIPTION_CONFIG)).toBe(true)
      })
    })
  })
})

describe('comebackOneRepMaxOf', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const dayMs = 86_400_000
  // 105 kg x 10 at RPE 10 estimates 140 kg.
  const setDaysBefore = (days: number) => ({
    performedAt: new Date(referenceMs - days * dayMs).toISOString(),
    loadG: 105000,
    reps: 10,
    rpeTenths: 100,
  })

  describe('Given sets that estimated 140 kg 20 days before the start', () => {
    describe('When the one rep max of the comeback is taken with no set in the workout', () => {
      it('Then it is 90% of the one rep max before the pause, 126 kg', () => {
        const input = { informedG: null, workSets: [setDaysBefore(20)] }
        expect(comebackOneRepMaxOf(input, [], referenceMs, PRESCRIPTION_CONFIG)).toBe(126000)
      })
    })
  })

  describe('Given sets that estimated 140 kg 40 days before the start, past the 28 days', () => {
    describe('When the one rep max of the comeback is taken', () => {
      it('Then it is still 90% of the one rep max before the pause', () => {
        const input = { informedG: null, workSets: [setDaysBefore(41), setDaysBefore(40)] }
        expect(comebackOneRepMaxOf(input, [], referenceMs, PRESCRIPTION_CONFIG)).toBe(126000)
      })
    })
  })

  describe('Given the range of 75% to 80% and the comeback after 20 days', () => {
    describe('When the prescribed load is taken', () => {
      it('Then the range applies on 126 kg and the load is 95 kg', () => {
        const range = { oneRepMaxMinPermille: 750, oneRepMaxMaxPermille: 800 }
        const input = { informedG: null, workSets: [setDaysBefore(20)] }
        expect(prescribedLoadGOf(range, input, referenceMs, PRESCRIPTION_CONFIG)).toBe(95000)
      })
    })
  })
})

describe('prescribedLoadGOf in a comeback with sets of the workout', () => {
  const referenceMs = Date.parse('2026-12-21T10:00:00.000Z')
  const range = { oneRepMaxMinPermille: 750, oneRepMaxMaxPermille: 800 }
  // 105 kg x 10 at RPE 10, 20 days before the start, estimates 140 kg before the pause.
  const input = {
    informedG: null,
    workSets: [
      {
        performedAt: new Date(referenceMs - 20 * 86_400_000).toISOString(),
        loadG: 105000,
        reps: 10,
        rpeTenths: 100,
      },
    ],
  }
  const workoutSet = (loadG: number, reps: number, rpeTenths: number) => ({
    performedAt: new Date(referenceMs + 120_000).toISOString(),
    loadG,
    reps,
    rpeTenths,
  })
  const take = (loadG: number, reps: number, rpeTenths: number) =>
    prescribedLoadGOf(range, input, referenceMs, PRESCRIPTION_CONFIG, [
      workoutSet(loadG, reps, rpeTenths),
    ])

  describe('Given a first set of 95 kg x 4 at RPE 9, above the target', () => {
    describe('When the load of the next set is taken', () => {
      it('Then it comes from the 1RM of that set, 110.8 kg, and falls to 85 kg', () => {
        expect(take(95000, 4, 90)).toBe(85000)
      })
    })
  })

  describe('Given a first set of 100 kg x 5 at RPE 6, below the target', () => {
    describe('When the load of the next set is taken', () => {
      it('Then it comes from the 1RM of that set, 130 kg, with no cut, and rises to 97.5 kg', () => {
        expect(take(100000, 5, 60)).toBe(97500)
      })
    })
  })

  describe('Given a first set of 120 kg x 5 at RPE 6, past the 1RM before the pause', () => {
    describe('When the load of the next set is taken', () => {
      it('Then the 1RM stops at the 140 kg before the pause and the load is 105 kg', () => {
        expect(take(120000, 5, 60)).toBe(105000)
      })
    })
  })
})

describe('comebackLoadGOf', () => {
  describe.each([
    [14000, 12500],
    [100000, 90000],
    [42500, 37500],
  ])('Given a last load of %i g', (lastLoadG, expected) => {
    describe('When the load of the comeback is taken', () => {
      it(`Then it is 90% down to the 2.5 kg step, ${expected} g`, () => {
        expect(comebackLoadGOf(lastLoadG, PRESCRIPTION_CONFIG)).toBe(expected)
      })
    })
  })
})
