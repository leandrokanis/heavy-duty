import { overallLevelOf, tierOf } from '@heavy-duty/game'
import { muscleGroupsOfDay } from '@/shared/muscle-groups-of-day'
import type { MuscleGroupLevels, Tier } from './levels.types'
import type { Today } from './today.types'

// Only the medal and the number: the group that limits it stays out, and a tap leads nowhere (D112).
export type OverallLevelView = {
  level: number
  tier: Tier
}

// A final value on the phone, from the copies of the workout of the day and the levels
// (ADR-034, addendum of wave 6b). Null with no level known.
export function overallLevelViewOf(
  today: Today,
  levels: MuscleGroupLevels | null,
): OverallLevelView | null {
  if (levels === null) return null
  const programGroups = new Set(
    today.days.flatMap((day) => muscleGroupsOfDay(day).map(({ slug }) => slug)),
  )
  const overall = overallLevelOf(
    levels.groups.map(({ muscleGroup, level, points, bestLevel }) => ({
      slug: muscleGroup.slug,
      progress: { level, points, bestLevel },
    })),
    programGroups,
  )
  if (overall === null) return null
  return { level: overall.level, tier: tierOf(overall.level) }
}
