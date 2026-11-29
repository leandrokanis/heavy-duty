import { GAME_CONFIG } from '@heavy-duty/game'
import { LevelBadge } from './level-badge'
import type { OverallLevelView } from './overall-level'

// The overall level in the game strip: the medal of its tier with the number, read only (D112).
export function OverallLevelItem({ view }: { view: OverallLevelView }) {
  return (
    <div
      role="img"
      aria-label={`Nível geral ${view.level} de ${GAME_CONFIG.maxLevel}`}
      className="flex min-h-[44px] min-w-0 flex-col items-center gap-(--space-4) rounded-(--radius-card) bg-(--color-background-grouped) px-(--space-8) py-(--space-12) text-center text-(--color-label)"
    >
      <LevelBadge level={view.level} tier={view.tier} size={32} />
      <span className="font-(--font-weight-semibold) text-(--color-label-secondary) text-(length:--font-size-footnote)">
        nível geral
      </span>
    </div>
  )
}
