import { formatLoadKg, formatRpe, formatTargetRpe } from './format'
import { RecordBadge } from './record-badge'

export type RecordedSetItemProps = {
  set: {
    setNumber: number
    loadG: number
    reps?: number | null
    seconds?: number | null
    rpeTenths?: number | null
    targetRpeTenths?: number | null
    record?: boolean
  }
  // "Série" for a work set; "Aquecimento" for a warm-up set, which never has a record.
  label?: string
}

// "RPE 9, alvo 8", or only the part the set has; empty with neither.
function effortTextOf(rpeTenths: number | null, targetRpeTenths: number | null): string {
  return [
    rpeTenths === null ? null : formatRpe(rpeTenths),
    targetRpeTenths === null ? null : formatTargetRpe(targetRpeTenths),
  ]
    .filter((part) => part !== null)
    .join(', ')
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

// The same set twice: the figures for the eye, the full sentence for the screen reader.
export function RecordedSetItem({ set, label = 'Série' }: RecordedSetItemProps) {
  const isTime = typeof set.seconds === 'number'
  const amount = isTime ? (set.seconds as number) : (set.reps ?? 0)
  const spoken = isTime
    ? plural(amount, 'segundo', 'segundos')
    : plural(amount, 'repetição', 'repetições')
  const effort = effortTextOf(set.rpeTenths ?? null, set.targetRpeTenths ?? null)
  return (
    <li className="rounded-(--radius-capsule) bg-(--color-fill) px-(--space-12) py-(--space-4) font-(--font-weight-semibold) text-(length:--font-size-subheadline) tabular-nums">
      <span aria-hidden="true" className="flex items-baseline gap-(--space-8)">
        <span className="text-(--color-label-secondary)">{`${label} ${set.setNumber}`}</span>
        <span>
          <span className="text-(--color-label)">{formatLoadKg(set.loadG)}</span>
          <span className="text-(--color-label-secondary)"> kg</span>
        </span>
        <span>
          <span className="text-(--color-label)">{amount}</span>
          <span className="text-(--color-label-secondary)">{isTime ? ' s' : ' rep'}</span>
        </span>
        {effort ? <span className="text-(--color-label-secondary)">{effort}</span> : null}
        {set.record ? <RecordBadge /> : null}
      </span>
      <span className="sr-only">{`${label} ${set.setNumber}: ${formatLoadKg(set.loadG)} kg, ${spoken}${effort ? `, ${effort}` : ''}${set.record ? ', recorde' : ''}`}</span>
    </li>
  )
}
