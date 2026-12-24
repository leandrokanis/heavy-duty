export type LevelRingProps = {
  letter: string
  // The way to the next level, 0 to 100; null with no level known, as an empty ring.
  progressPercent: number | null
}

const RING_RADIUS = 25
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

// The letter of the day inside the ring of its level. Decorative: the card names the level.
export function LevelRing({ letter, progressPercent }: LevelRingProps) {
  const filled = (progressPercent ?? 0) / 100
  return (
    <span aria-hidden="true" className="relative inline-flex size-14 shrink-0">
      <svg aria-hidden="true" viewBox="0 0 56 56" className="size-14 -rotate-90">
        <circle
          cx="28"
          cy="28"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="5"
          className="stroke-(--color-fill-strong)"
        />
        {filled > 0 ? (
          <circle
            data-level-ring=""
            cx="28"
            cy="28"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - filled)}
            className="stroke-(--color-game-xp)"
          />
        ) : null}
        <circle cx="28" cy="28" r="19" className="fill-(--color-fill)" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-(--font-weight-bold) text-(--color-label) text-(length:--font-size-unit) leading-none">
        {letter}
      </span>
    </span>
  )
}
