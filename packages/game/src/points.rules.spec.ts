import { describe, expect, it } from 'vitest'
import {
  effortPermilleOf,
  isInWindowAt,
  multiplierPercentOf,
  rankOf,
  type SetPlan,
  setPointsOf,
  shownSetPointsOf,
} from './index.ts'

const benchPlan: SetPlan = { plannedLoadG: 40000, targetReps: 10, targetSeconds: null }

describe('setPointsOf', () => {
  describe('Given a plan of 10 reps with 40 kg', () => {
    describe('When the set meets the plan', () => {
      it('Then it yields 10 points', () => {
        expect(setPointsOf({ loadG: 40000, reps: 10, seconds: null }, benchPlan, 100)).toBe(10)
      })
    })

    describe('When the set triples the planned volume', () => {
      it('Then it yields 20 points, the double of the plan', () => {
        expect(setPointsOf({ loadG: 60000, reps: 20, seconds: null }, benchPlan, 100)).toBe(20)
      })
    })

    describe('When the set does half of the planned volume', () => {
      it('Then it yields 5 points', () => {
        expect(setPointsOf({ loadG: 40000, reps: 5, seconds: null }, benchPlan, 100)).toBe(5)
      })
    })

    describe('When the set meets the plan with the double multiplier', () => {
      it('Then it yields 20 points', () => {
        expect(setPointsOf({ loadG: 40000, reps: 10, seconds: null }, benchPlan, 200)).toBe(20)
      })
    })

    describe('When the set triples the plan with the double multiplier', () => {
      it('Then it yields 40 points', () => {
        expect(setPointsOf({ loadG: 60000, reps: 20, seconds: null }, benchPlan, 200)).toBe(40)
      })
    })

    describe('When the ratio falls between two whole points', () => {
      it('Then the points round to the nearest integer', () => {
        // 42.5 kg × 10 over 40 kg × 10 is 10.625 points.
        expect(setPointsOf({ loadG: 42500, reps: 10, seconds: null }, benchPlan, 100)).toBe(11)
      })
    })

    describe('When the set is done with no load', () => {
      it('Then it yields no points, as its volume is zero', () => {
        expect(setPointsOf({ loadG: 0, reps: 10, seconds: null }, benchPlan, 100)).toBe(0)
      })
    })
  })

  describe('Given a plan with load 0', () => {
    const plan: SetPlan = { plannedLoadG: 0, targetReps: 12, targetSeconds: null }

    describe('When the set does 18 reps with an extra load', () => {
      it('Then the ratio uses only the reps', () => {
        expect(setPointsOf({ loadG: 10000, reps: 18, seconds: null }, plan, 100)).toBe(15)
      })
    })
  })

  describe('Given a timed plan of 60 seconds', () => {
    const plan: SetPlan = { plannedLoadG: 0, targetSeconds: 60, targetReps: null }

    describe('When the set lasts 45 seconds', () => {
      it('Then the ratio uses the seconds', () => {
        expect(setPointsOf({ loadG: 0, reps: null, seconds: 45 }, plan, 100)).toBe(8)
      })
    })
  })

  describe('Given a set with no plan', () => {
    describe('When its points are counted', () => {
      it('Then it counts as meeting the plan', () => {
        expect(setPointsOf({ loadG: 30000, reps: 8, seconds: null }, null, 200)).toBe(20)
      })
    })
  })

  describe('Given a plan of reps and a set measured in seconds', () => {
    describe('When its points are counted', () => {
      it('Then the plan does not apply and the set counts as meeting it', () => {
        expect(setPointsOf({ loadG: 0, reps: null, seconds: 30 }, benchPlan, 100)).toBe(10)
      })
    })
  })
})

describe('setPointsOf with the target RPE', () => {
  const targetEight = { ...benchPlan, targetRpeTenths: 80 }

  describe('Given a plan of 10 reps with 40 kg at RPE 8', () => {
    describe('When the set meets the plan at RPE 8', () => {
      it('Then it yields the full 10 points', () => {
        const done = { loadG: 40000, reps: 10, seconds: null, rpeTenths: 80 }
        expect(setPointsOf(done, targetEight, 100)).toBe(10)
      })
    })

    describe('When the set meets the plan at RPE 5', () => {
      it('Then it yields half of the points', () => {
        const done = { loadG: 40000, reps: 10, seconds: null, rpeTenths: 50 }
        expect(setPointsOf(done, targetEight, 100)).toBe(5)
      })
    })
  })

  describe('Given a plan of 20 reps with 150 kg at RPE 8', () => {
    describe('When the set does 300 kg x 20 at RPE 6,5 with the double multiplier', () => {
      it('Then the capped double, the double multiplier and 87.5% give 35 points', () => {
        const plan = {
          plannedLoadG: 150000,
          targetReps: 20,
          targetSeconds: null,
          targetRpeTenths: 80,
        }
        const done = { loadG: 300000, reps: 20, seconds: null, rpeTenths: 65 }
        expect(setPointsOf(done, plan, 200)).toBe(35)
      })
    })
  })
})

describe('effortPermilleOf', () => {
  const targetEight = { ...benchPlan, targetRpeTenths: 80 }
  const doneAt = (rpeTenths: number | null) => ({
    loadG: 40000,
    reps: 10,
    seconds: null,
    rpeTenths,
  })

  describe('Given a target RPE of 8', () => {
    describe.each([
      ['RPE 8, at the target', 80, 1000],
      ['RPE 10, above the target', 100, 1000],
      ['RPE 7, inside the tolerance of 1 point', 70, 1000],
      ['RPE 6,5', 65, 875],
      ['RPE 6', 60, 750],
      ['RPE 5', 50, 500],
      ['RPE 3, below the minimum', 30, 500],
    ])('When the set is done at %s', (_name, rpeTenths, expected) => {
      it(`Then the effort factor is ${expected} permille`, () => {
        expect(effortPermilleOf(doneAt(rpeTenths), targetEight)).toBe(expected)
      })
    })

    describe('When the set has no RPE', () => {
      it('Then the effort factor is full', () => {
        expect(effortPermilleOf(doneAt(null), targetEight)).toBe(1000)
      })
    })
  })

  describe('Given a plan with no target RPE', () => {
    describe('When the set is done at RPE 5', () => {
      it('Then the effort factor is full', () => {
        expect(effortPermilleOf(doneAt(50), benchPlan)).toBe(1000)
      })
    })
  })

  describe('Given no plan', () => {
    describe('When the set is done at RPE 5', () => {
      it('Then the effort factor is full', () => {
        expect(effortPermilleOf(doneAt(50), null)).toBe(1000)
      })
    })
  })
})

describe('multiplierPercentOf', () => {
  describe('Given a set inside the window of a group', () => {
    it('Then the points double', () => {
      expect(multiplierPercentOf({ inWindow: true })).toBe(200)
    })
  })

  describe('Given a set outside every window', () => {
    it('Then the points are the common ones', () => {
      expect(multiplierPercentOf({ inWindow: false })).toBe(100)
    })
  })

  describe('Given a window percent above the maximum multiplier', () => {
    it('Then the multiplier stops at the maximum', () => {
      const config = {
        windowPercent: 300,
        outsideWindowPercent: 100,
        welcomeBackPercent: 200,
        muscleMemoryPercent: 200,
        maxMultiplierPercent: 200,
      }

      expect(multiplierPercentOf({ inWindow: true }, config)).toBe(200)
    })
  })

  describe('Given a group below its best level outside the window', () => {
    it('Then the points double by the muscle memory', () => {
      expect(multiplierPercentOf({ inWindow: false, muscleMemory: true })).toBe(200)
    })
  })

  describe('Given a group below its best level inside the window', () => {
    it('Then the points double, and do not quadruple', () => {
      expect(multiplierPercentOf({ inWindow: true, muscleMemory: true, welcomeBack: true })).toBe(
        200,
      )
    })
  })
})

describe('isInWindowAt', () => {
  const window = {
    opensAt: '2026-11-22T18:00:00.000Z',
    closesAt: '2026-11-26T18:00:00.000Z',
  }

  describe('Given an instant before the window opens', () => {
    it('Then the set is outside the window', () => {
      expect(isInWindowAt(window, Date.parse('2026-11-22T17:59:59.999Z'))).toBe(false)
    })
  })

  describe('Given the instant the window opens', () => {
    it('Then the set is inside the window', () => {
      expect(isInWindowAt(window, Date.parse('2026-11-22T18:00:00.000Z'))).toBe(true)
    })
  })

  describe('Given the instant the window closes', () => {
    it('Then the set is already outside the window', () => {
      expect(isInWindowAt(window, Date.parse('2026-11-26T18:00:00.000Z'))).toBe(false)
    })
  })

  describe('Given a group with no window', () => {
    it('Then the set is outside the window', () => {
      expect(
        isInWindowAt({ opensAt: null, closesAt: null }, Date.parse('2026-11-23T12:00:00.000Z')),
      ).toBe(false)
    })
  })
})

describe('shownSetPointsOf', () => {
  const done = { loadG: 40000, reps: 10, seconds: null }

  describe('Given a set at plan whose primary groups have no bonus', () => {
    it('Then it shows the common 10 points', () => {
      expect(shownSetPointsOf(done, benchPlan, [{ inWindow: false }])).toEqual({
        points: 10,
        multiplierPercent: 100,
      })
    })
  })

  describe('Given a set at plan with one primary group in its window and another out of it', () => {
    it('Then it shows the double, the highest multiplier of the primary groups', () => {
      expect(shownSetPointsOf(done, benchPlan, [{ inWindow: false }, { inWindow: true }])).toEqual({
        points: 20,
        multiplierPercent: 200,
      })
    })
  })

  describe('Given a set with no primary group', () => {
    it('Then it shows the common points', () => {
      expect(shownSetPointsOf(done, benchPlan, []).points).toBe(10)
    })
  })
})

describe('rankOf', () => {
  describe('Given a workout with fewer points than one workout of the period', () => {
    it('Then it is second', () => {
      expect(rankOf(120, [150, 90, 60])).toBe(2)
    })
  })

  describe('Given a workout tied with another one at the top', () => {
    it('Then both share the first position', () => {
      expect(rankOf(150, [150, 90])).toBe(1)
    })
  })

  describe('Given the points of the workout itself among the points of the period', () => {
    it('Then the workout does not count against itself', () => {
      expect(rankOf(90, [150, 90, 60])).toBe(2)
    })
  })

  describe('Given a period with no other workout', () => {
    it('Then the workout is first', () => {
      expect(rankOf(0, [])).toBe(1)
    })
  })
})
