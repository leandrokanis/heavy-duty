import { GAME_CONFIG, type GameConfig } from './game.config.ts'
import { type GroupProgress, levelCostOf, startingProgress } from './level.rules.ts'
import type { PlannedDay } from './overall-level.rules.ts'

// The integer part is the level on the card; the permille is the way to the next level, on the ring.
export type LetterLevel = { level: number; progressPermille: number }

const PERMILLE = 1000

type LetterLevelConfig = Pick<
  GameConfig,
  'minLevel' | 'maxLevel' | 'levelBaseCost' | 'levelCostStep'
>

// A group counts with the part of its bar already filled, in thousandths of a level.
function levelPermilleOf({ level, points }: GroupProgress, config: LetterLevelConfig): number {
  if (level >= config.maxLevel) return config.maxLevel * PERMILLE
  const filled = Math.min(
    PERMILLE - 1,
    Math.floor((points * PERMILLE) / levelCostOf(level, config)),
  )
  return level * PERMILLE + filled
}

// Decision D115: the mean of the levels of the primary groups of the letter, weighed by the work
// sets each group has in it. A group the levels do not list starts at the first level.
export function letterLevelOf(
  exercises: PlannedDay['exercises'],
  progressBySlug: Readonly<Record<string, GroupProgress>>,
  config: LetterLevelConfig = GAME_CONFIG,
): LetterLevel | null {
  let sets = 0
  let weighted = 0
  for (const exercise of exercises) {
    for (const slug of new Set(exercise.muscleGroupSlugs)) {
      const progress = progressBySlug[slug] ?? startingProgress(config)
      sets += exercise.sets
      weighted += exercise.sets * levelPermilleOf(progress, config)
    }
  }
  if (sets === 0) return null
  const meanPermille = Math.floor(weighted / sets)
  if (meanPermille >= config.maxLevel * PERMILLE) {
    return { level: config.maxLevel, progressPermille: PERMILLE }
  }
  return {
    level: Math.floor(meanPermille / PERMILLE),
    progressPermille: meanPermille % PERMILLE,
  }
}
