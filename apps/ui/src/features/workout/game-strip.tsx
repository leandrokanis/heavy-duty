import type { WeekStreak } from '@/features/period/period.types'
import type { OverallLevelView } from './overall-level'
import { OverallLevelItem } from './overall-level-item'
import { StreakItem } from './streak-item'
import { WeekPointsItem } from './week-points-item'
import { WeeklyGoalItem } from './weekly-goal-item'
import type { WeekWindows } from './weekly-windows.types'

export type GameStripProps = {
  overallLevel: OverallLevelView | null
  week: WeekWindows | null
  // Null when the strip leaves the streak out (shownStreakOf).
  streak?: WeekStreak | null
  // Null with no points known for the week of now (weekPointsOf).
  weekPoints?: number | null
}

// The game strip on top of the workout of the day: the overall level, the streak of weeks, the
// weekly goal and the points of the week (D78, D102), each shown only when known; with no goal
// set, the goal stays out (D76). Every item is read only (D112).
export function GameStrip({
  overallLevel,
  week,
  streak = null,
  weekPoints = null,
}: GameStripProps) {
  const weeklyGoal = week?.weeklyGoal ?? null
  if (overallLevel === null && weeklyGoal === null && streak === null && weekPoints === null) {
    return null
  }
  return (
    <section aria-label="Faixa de jogo" className="flex flex-col">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(0,1fr))] gap-(--space-8)">
        {overallLevel && <OverallLevelItem view={overallLevel} />}
        {streak && <StreakItem streak={streak} />}
        {week && weeklyGoal !== null && (
          <WeeklyGoalItem weeklyGoal={weeklyGoal} windowsUsed={week.windowsUsed} />
        )}
        {weekPoints !== null && <WeekPointsItem points={weekPoints} />}
      </div>
    </section>
  )
}
