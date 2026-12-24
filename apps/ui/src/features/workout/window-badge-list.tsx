import { WindowStateIcon } from '@/shared/window-state-icon'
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

const STATE_TEXT: Record<WindowBadgeState, string> = {
  open: 'em janela',
  resting: 'descansando',
  cooling: 'esfriando',
}

// Spans with roles, so it can sit inside the button of a row: the text joins the name of the button.
// Only the icon shows the state; the screen reader hears it after the group (D109).
export function WindowBadgeList({ badges }: WindowBadgeListProps) {
  if (badges.length === 0) return null
  return (
    // biome-ignore lint/a11y/useSemanticElements: a ul cannot sit inside the button of the row.
    <span role="list" className="flex flex-wrap gap-x-(--space-12) gap-y-(--space-4)">
      {badges.map((badge) => {
        return (
          // biome-ignore lint/a11y/useSemanticElements: an li cannot sit inside the button of the row.
          <span
            key={badge.slug}
            role="listitem"
            className="inline-flex items-center gap-(--space-4) text-(--color-label) text-(length:--font-size-footnote)"
          >
            <WindowStateIcon state={badge.state} />
            <span>{capitalized(badge.name)}</span>
            <span className="sr-only">{`, ${STATE_TEXT[badge.state]}`}</span>
          </span>
        )
      })}
    </span>
  )
}
