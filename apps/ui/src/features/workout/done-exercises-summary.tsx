import { useId } from 'react'
import type { DoneExercise } from './done-exercises'
import { formatVolumeKg } from './format'
import { RecordedSetItem } from './recorded-set-item'

function totalOf({ kind, volumeG, seconds }: DoneExercise): string {
  return kind === 'time' ? `Tempo · ${seconds} s` : `Carga total · ${formatVolumeKg(volumeG)} kg`
}

// What the athlete did, to check before leaving the gym (US-F03-10, D110): the sets of each
// exercise and its total load, or its time when timed (D46).
export function DoneExercisesSummary({ items }: { items: DoneExercise[] }) {
  const titleId = useId()
  if (items.length === 0) return null
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-(--space-8)">
      <h2
        id={titleId}
        className="m-0 px-(--space-4) font-(--font-weight-semibold) text-(--color-label-secondary) text-(length:--font-size-footnote) uppercase tracking-(--font-tracking-caps)"
      >
        Exercícios feitos
      </h2>
      <ul className="m-0 flex list-none flex-col overflow-hidden rounded-(--radius-card) bg-(--color-background-grouped) p-0">
        {items.map((item) => (
          <li
            key={item.plannedExerciseId}
            className="flex flex-col gap-(--space-8) border-(--color-separator) border-t px-(--space-16) py-(--space-12) first:border-t-0"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-(--space-12) gap-y-(--space-4)">
              <h3 className="m-0 break-words font-(--font-weight-semibold) text-(--color-label) text-(length:--font-size-body)">
                {item.name}
              </h3>
              <p className="m-0 text-(--color-label-secondary) text-(length:--font-size-subheadline) tabular-nums">
                {totalOf(item)}
              </p>
            </div>
            <ul
              aria-label={`Séries de ${item.name}`}
              className="m-0 flex list-none flex-wrap gap-(--space-8) p-0"
            >
              {item.sets.map((set) => (
                <RecordedSetItem key={set.id} set={set} />
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}
