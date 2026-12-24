import { describe, expect, it } from 'vitest'
import { letterLevelViewOf, letterWindowViewOf } from './letter-card'
import type { MuscleGroupLevels } from './levels.types'
import { CHEST, CRUCIFIXO, SUPINO_RETO, TRICEPS, TRICEPS_POLIA, todayDay } from './test-today'
import type { ActivityWindows, GroupWindow } from './windows.types'

const HOUR_MS = 3_600_000
const NOW_MS = Date.parse('2026-12-24T12:00:00.000Z')
const iso = (hours: number) => new Date(NOW_MS + hours * HOUR_MS).toISOString()

function levelsOf(...groups: [string, number, number?][]): MuscleGroupLevels {
  return {
    now: iso(0),
    groups: groups.map(([slug, level, points = 0]) => ({
      muscleGroup: { slug, name: slug },
      level,
      points,
      levelCost: 40 + 3 * (level - 1),
      bestLevel: level,
      tier: 'bronze',
    })),
  }
}

function windowOf(
  group: { slug: string; name: string },
  trained: number,
  opens: number,
  closes: number,
): GroupWindow {
  return {
    muscleGroup: group,
    state: 'open',
    lastTrainedAt: iso(trained),
    opensAt: iso(opens),
    closesAt: iso(closes),
  }
}

function windowsOf(...groups: GroupWindow[]): ActivityWindows {
  return { now: iso(0), groups }
}

// Letter A: chest in supino (3 sets) and crucifixo (3 sets), triceps in the pulley (3 sets).
const DAY_A = todayDay('A', 'Superior', [SUPINO_RETO, CRUCIFIXO, TRICEPS_POLIA])

describe('letterLevelViewOf', () => {
  describe('Given 6 sets of chest at level 9 and 3 of triceps at level 3 with half its bar', () => {
    it('Then the card shows level 7 and the ring 15% of the way to level 8', () => {
      // Level 3 costs 46 points: (6 × 9000 + 3 × 3478) ÷ 9 = 7159 thousandths.
      expect(letterLevelViewOf(DAY_A, levelsOf(['chest', 9], ['triceps', 3, 22]))).toEqual({
        level: 7,
        progressPercent: 15,
      })
    })
  })

  describe('Given no level known on the device', () => {
    it('Then the card shows no level', () => {
      expect(letterLevelViewOf(DAY_A, null)).toBeNull()
    })
  })
})

describe('letterWindowViewOf', () => {
  describe('Given chest and triceps in their windows since 78 hours ago, closing in 18 hours', () => {
    it('Then the band is open, reads "Fecha em 18 h" and the bar shows the time left', () => {
      const windows = windowsOf(windowOf(CHEST, -102, -78, 18), windowOf(TRICEPS, -102, -78, 18))

      expect(letterWindowViewOf(DAY_A, windows, NOW_MS)).toEqual({
        state: 'open',
        text: 'Fecha em 18 h',
        barPercent: 19,
      })
    })
  })

  describe('Given both groups trained 19 hours ago, opening in 5 hours', () => {
    it('Then the band is resting, reads "Abre em 5 h" and the bar fills toward the opening', () => {
      const windows = windowsOf(windowOf(CHEST, -19, 5, 101), windowOf(TRICEPS, -19, 5, 101))

      expect(letterWindowViewOf(DAY_A, windows, NOW_MS)).toEqual({
        state: 'resting',
        text: 'Abre em 5 h',
        barPercent: 79,
      })
    })
  })

  describe('Given both groups closed two days ago', () => {
    it('Then the band is cooling, reads "Janela fechou há 2 dias" and has no bar', () => {
      const windows = windowsOf(
        windowOf(CHEST, -168, -144, -48),
        windowOf(TRICEPS, -170, -146, -50),
      )

      expect(letterWindowViewOf(DAY_A, windows, NOW_MS)).toEqual({
        state: 'cooling',
        text: 'Janela fechou há 2 dias',
        barPercent: null,
      })
    })
  })

  describe('Given the groups of the letter never trained', () => {
    it('Then the band reads "Sem janela ainda", with no bar', () => {
      expect(letterWindowViewOf(DAY_A, windowsOf(), NOW_MS)).toEqual({
        state: 'none',
        text: 'Sem janela ainda',
        barPercent: null,
      })
    })
  })

  describe('Given no windows known on the device', () => {
    it('Then the card shows no band', () => {
      expect(letterWindowViewOf(DAY_A, null, NOW_MS)).toBeNull()
    })
  })
})
