import type { CSSProperties } from 'react'
import type { MuscleGroupLevel } from '@/features/workout/levels.types'
import { DRAIN } from '@/features/workout/window-badge-list'
import { WindowStateIcon } from '@/shared/window-state-icon'
import { type BodyMapGroup, figureStateOf } from './body-map'

export function capitalized(name: string): string {
  return name.charAt(0).toLocaleUpperCase('pt-BR') + name.slice(1)
}

// The icon of the state, the same as on the workout of the day; a group with no window keeps the
// neutral dot of the figure, beside the text of the state.
export function StateIndicator({ group, size }: { group: BodyMapGroup; size?: number }) {
  const state = figureStateOf(group)
  if (state !== 'neutral') return <WindowStateIcon state={state} size={size} />
  return (
    <span
      aria-hidden="true"
      className="size-[10px] shrink-0 rounded-(--radius-circle)"
      style={{
        background: 'var(--color-body-plate)',
        boxShadow: 'inset 0 0 0 1.5px var(--color-body-base)',
      }}
    />
  )
}

const BAR_HEIGHT = { small: 'h-[4px]', large: 'h-[10px]' } as const

// The bar of the level, in stripes while the group cools (US-F10-03); the text says the level.
export function LevelBar({
  level,
  size,
}: {
  level: MuscleGroupLevel
  size: keyof typeof BAR_HEIGHT
}) {
  const fill = `${Math.min(100, Math.round((level.points / level.levelCost) * 100))}%`
  const cooling = level.cooling === true
  return (
    <span
      aria-hidden="true"
      className={`block w-full overflow-hidden rounded-(--radius-capsule) bg-(--color-fill) ${BAR_HEIGHT[size]}`}
    >
      <b
        data-level-bar=""
        data-cooling={cooling ? '' : undefined}
        style={{ '--level-fill': fill, ...(cooling ? { background: DRAIN } : {}) } as CSSProperties}
        className="block h-full w-(--level-fill) rounded-(--radius-capsule) bg-linear-to-r from-(--color-game-xp) to-(--color-game-xp-2)"
      />
    </span>
  )
}
