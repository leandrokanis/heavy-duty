import { Hourglass, type LucideIcon, Snowflake, Sun } from 'lucide-react'

export type WindowIconState = 'open' | 'resting' | 'cooling'

export type WindowStateIconProps = {
  state: WindowIconState
  size?: number
}

// The one pair of shape and colour of each state across the app; the shape alone separates the
// states, as the colour cannot be the only sign (DESIGN.md, Section 11.1).
const STATE_ICON: Record<WindowIconState, { icon: LucideIcon; color: string }> = {
  open: { icon: Sun, color: 'text-(--color-window-open)' },
  resting: { icon: Hourglass, color: 'text-(--color-window-rest)' },
  cooling: { icon: Snowflake, color: 'text-(--color-window-cooling)' },
}

// Decorative: the text beside it, visible or for the screen reader, says the state.
export function WindowStateIcon({ state, size = 14 }: WindowStateIconProps) {
  const { icon: Icon, color } = STATE_ICON[state]
  return (
    <Icon
      aria-hidden="true"
      data-window-icon={state}
      size={size}
      strokeWidth={2.25}
      className={`shrink-0 ${color}`}
    />
  )
}
