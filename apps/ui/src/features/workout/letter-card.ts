import {
  type GroupProgress,
  type GroupWindowBounds,
  letterLevelOf,
  letterWindowOf,
} from '@heavy-duty/game'
import { muscleGroupsOfDay } from '@/shared/muscle-groups-of-day'
import type { MuscleGroupLevels } from './levels.types'
import type { TodayDay } from './today.types'
import { formatCoolingFor, formatWindowIn } from './window-format'
import type { ActivityWindows, WindowState } from './windows.types'

export type LetterLevelView = { level: number; progressPercent: number }

// What the band of the card shows; barPercent is null when the state has no bar.
export type LetterWindowView = { state: WindowState; text: string; barPercent: number | null }

// Final on the phone (ADR-034), from the copies of the workout of the day and the levels; null with
// no level known on the device.
export function letterLevelViewOf(
  day: TodayDay,
  levels: MuscleGroupLevels | null,
): LetterLevelView | null {
  if (levels === null) return null
  const progressBySlug: Record<string, GroupProgress> = {}
  for (const { muscleGroup, level, points, bestLevel } of levels.groups) {
    progressBySlug[muscleGroup.slug] = { level, points, bestLevel }
  }
  const letterLevel = letterLevelOf(
    day.exercises.map(({ sets, muscleGroups }) => ({
      sets,
      // A copy of the day saved on the device before this field existed has no groups.
      muscleGroupSlugs: (muscleGroups ?? []).map(({ slug }) => slug),
    })),
    progressBySlug,
  )
  if (letterLevel === null) return null
  return {
    level: letterLevel.level,
    progressPercent: Math.floor(letterLevel.progressPermille / 10),
  }
}

const percentOf = (partMs: number, wholeMs: number) =>
  wholeMs <= 0 ? 0 : Math.min(100, Math.max(0, Math.round((partMs * 100) / wholeMs)))

// The band follows the clock with the copy of the windows; null with no windows known on the device.
export function letterWindowViewOf(
  day: TodayDay,
  windows: ActivityWindows | null,
  nowMs: number,
): LetterWindowView | null {
  if (windows === null) return null
  const windowsBySlug: Record<string, GroupWindowBounds> = {}
  for (const group of windows.groups) windowsBySlug[group.muscleGroup.slug] = group
  const window = letterWindowOf(
    muscleGroupsOfDay(day).map(({ slug }) => slug),
    windowsBySlug,
    nowMs,
  )
  switch (window.state) {
    case 'none':
      return { state: 'none', text: 'Sem janela ainda', barPercent: null }
    case 'open':
      return {
        state: 'open',
        text: `Fecha em ${formatWindowIn(window.closesAtMs, nowMs)}`,
        barPercent: percentOf(window.closesAtMs - nowMs, window.closesAtMs - window.opensAtMs),
      }
    case 'resting':
      return {
        state: 'resting',
        text: `Abre em ${formatWindowIn(window.opensAtMs, nowMs)}`,
        barPercent: percentOf(nowMs - window.restStartMs, window.opensAtMs - window.restStartMs),
      }
    case 'cooling':
      return {
        state: 'cooling',
        text: `Janela fechou ${formatCoolingFor(window.closesAtMs, nowMs)}`,
        barPercent: null,
      }
  }
}
