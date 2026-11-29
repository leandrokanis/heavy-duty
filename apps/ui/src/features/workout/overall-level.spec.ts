import { describe, expect, it } from 'vitest'
import type { MuscleGroupLevels } from './levels.types'
import { overallLevelViewOf } from './overall-level'
import { CHEST, PRANCHA, SUPINO_RETO, TRICEPS_POLIA, todayBody, todayDay } from './test-today'

function levelsOf(...groups: [string, string, number, number?][]): MuscleGroupLevels {
  return {
    now: '2026-11-24T12:00:00.000Z',
    groups: groups.map(([slug, name, level, points = 0]) => ({
      muscleGroup: { slug, name },
      level,
      points,
      levelCost: 40 + 3 * (level - 1),
      bestLevel: level,
      tier: 'bronze',
    })),
  }
}

// Letter A trains chest (3 sets) and abs; letter B trains triceps and chest (6 sets).
const TODAY = todayBody([
  todayDay('A', 'Superior', [SUPINO_RETO, PRANCHA]),
  todayDay('B', 'Empurrar', [TRICEPS_POLIA, { ...SUPINO_RETO, sets: 6, muscleGroups: [CHEST] }]),
])
const LEVELS = levelsOf(
  ['chest', 'peito', 2],
  ['triceps', 'tríceps', 5],
  ['abs', 'abdômen', 3],
  ['calves', 'panturrilhas', 1],
)

describe('overallLevelViewOf', () => {
  describe('Given chest at level 2, the weakest of the program, and calves at 1 out of it', () => {
    it('Then the overall level is 2, in bronze, with no group and no letter to lead to (D112)', () => {
      expect(overallLevelViewOf(TODAY, LEVELS)).toEqual({ level: 2, tier: 'bronze' })
    })
  })

  describe('Given no level known on the device', () => {
    it('Then there is no overall level', () => {
      expect(overallLevelViewOf(TODAY, null)).toBeNull()
    })
  })
})
