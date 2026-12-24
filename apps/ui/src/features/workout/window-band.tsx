import { WindowStateIcon } from '@/shared/window-state-icon'
import type { LetterWindowView } from './letter-card'

// Only the open and the resting bands have a bar: the time left and the time until it opens.
const BAR: Partial<Record<LetterWindowView['state'], { fill: string; label: string }>> = {
  open: { fill: 'bg-(--color-window-open)', label: 'Tempo restante da janela' },
  resting: { fill: 'bg-(--color-window-rest)', label: 'Tempo até abrir' },
}

// The window of the letter: the icon of the state, the time and, open or resting, the bar of the time.
export function WindowBand({ state, text, barPercent }: LetterWindowView) {
  const bar = BAR[state]
  return (
    <span className="flex min-h-5 items-center gap-(--space-8) text-(length:--font-size-footnote)">
      {state === 'none' ? null : <WindowStateIcon state={state} size={16} />}
      <span
        className={`shrink-0 font-(--font-weight-semibold) ${state === 'none' ? 'text-(--color-label-secondary)' : 'text-(--color-label)'}`}
      >
        {text}
      </span>
      {bar && barPercent !== null ? (
        <span
          role="progressbar"
          aria-label={bar.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={barPercent}
          className="h-[6px] min-w-10 flex-1 overflow-hidden rounded-(--radius-capsule) bg-(--color-fill-strong)"
        >
          <span
            className={`block h-full rounded-[inherit] ${bar.fill}`}
            style={{ width: `${barPercent}%` }}
          />
        </span>
      ) : null}
    </span>
  )
}
