import { Hourglass, type LucideIcon, Snowflake, Sun } from 'lucide-react'
import type { WindowBadge, WindowBadgeState } from './window-badges'

export type WindowBadgeListProps = {
  badges: WindowBadge[]
}

export const HATCH =
  'repeating-linear-gradient(45deg, var(--color-window-cooling) 0 2px, color-mix(in srgb, var(--color-window-cooling) 35%, transparent) 2px 5px)'

// The stripes of a bar that drains while the group cools, as on the indicator of the window.
export const DRAIN =
  'repeating-linear-gradient(45deg, var(--color-window-cooling) 0 2px, color-mix(in srgb, var(--color-window-cooling) 45%, transparent) 2px 4px)'

function capitalized(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1)
}

// Each state has a shape of its own, as the colour cannot be its only sign (DESIGN.md, Section 11.1).
// Resting is drawn in the secondary label: the window-rest colour measures under 3:1 on light.
const STATE_ICON: Record<WindowBadgeState, { icon: LucideIcon; color: string; text: string }> = {
  open: { icon: Sun, color: 'text-(--color-window-open)', text: 'em janela' },
  resting: { icon: Hourglass, color: 'text-(--color-label-secondary)', text: 'descansando' },
  cooling: { icon: Snowflake, color: 'text-(--color-window-cooling)', text: 'esfriando' },
}

// Spans with roles, so it can sit inside the button of a row: the text joins the name of the button.
// Only the icon shows the state; the screen reader hears it after the group (D109).
export function WindowBadgeList({ badges }: WindowBadgeListProps) {
  if (badges.length === 0) return null
  return (
    // biome-ignore lint/a11y/useSemanticElements: a ul cannot sit inside the button of the row.
    <span role="list" className="flex flex-wrap gap-x-(--space-12) gap-y-(--space-4)">
      {badges.map((badge) => {
        const { icon: Icon, color, text } = STATE_ICON[badge.state]
        return (
          // biome-ignore lint/a11y/useSemanticElements: an li cannot sit inside the button of the row.
          <span
            key={badge.slug}
            role="listitem"
            className="inline-flex items-center gap-(--space-4) text-(--color-label) text-(length:--font-size-footnote)"
          >
            <Icon
              aria-hidden="true"
              data-window-icon={badge.state}
              size={14}
              strokeWidth={2.25}
              className={`shrink-0 ${color}`}
            />
            <span>{capitalized(badge.name)}</span>
            <span className="sr-only">{`, ${text}`}</span>
          </span>
        )
      })}
    </span>
  )
}
