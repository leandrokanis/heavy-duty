import { type MouseEvent, useId } from 'react'
import { FIGURE, type FigureView, NEUTRAL_MUSCLES } from './body-figure-paths'
import { type BodyMapGroup, type FigureState, figureStateOf } from './body-map'

const FIGURE_WIDTH = 200
const VIEW_OFFSET: Record<FigureView, number> = { front: 4, back: 216 }
const VIEWS: FigureView[] = ['front', 'back']

function mirrored(d: string): string {
  let command = ''
  let index = 0
  return d
    .trim()
    .split(/[\s,]+/)
    .map((token) => {
      if (/^[A-Za-z]$/.test(token)) {
        command = token
        index = 0
        return token
      }
      const value = Number(token)
      const isX = command !== 'Z' && index % 2 === 0
      index += 1
      return isX ? String(FIGURE_WIDTH - value) : token
    })
    .join(' ')
}

type Region = { key: string; paths: string[] }

// Both halves of each part, gathered by region in the order the prototype draws them.
function regionsOf(view: FigureView): Region[] {
  const regions = new Map<string, string[]>()
  for (const { key, d } of FIGURE[view].parts) {
    regions.set(key, [...(regions.get(key) ?? []), d, mirrored(d)])
  }
  return [...regions].map(([key, paths]) => ({ key, paths }))
}

const BASE: Record<FigureView, string[]> = {
  front: FIGURE.front.base.flatMap(({ d, centred }) => (centred ? [d] : [d, mirrored(d)])),
  back: FIGURE.back.base.flatMap(({ d, centred }) => (centred ? [d] : [d, mirrored(d)])),
}
const REGIONS: Record<FigureView, Region[]> = { front: regionsOf('front'), back: regionsOf('back') }

const FLAT_FILL: Record<Exclude<FigureState, 'cooling'>, string> = {
  open: 'var(--color-window-open)',
  resting: 'var(--color-window-rest)',
  neutral: 'var(--color-body-plate)',
}

const PLATE_STROKE = {
  stroke: 'var(--color-body-base)',
  strokeWidth: 2.2,
  strokeLinejoin: 'round',
} as const

export type BodyFigureProps = {
  groups: BodyMapGroup[]
  selectedSlug: string | null
  // Absent on a figure only to look at, as the reduced map of a snapshot.
  onSelect?: (slug: string) => void
  className?: string
}

// Decorative for the screen reader: the list of the groups below says the same in text. The tap on
// a part is a shortcut to the row of the group, which keyboard and screen reader use.
export function BodyFigure({
  groups,
  selectedSlug,
  onSelect,
  className = 'max-h-[420px]',
}: BodyFigureProps) {
  const hatchId = useId()
  const stateOf = (slug: string): FigureState | null => {
    if (NEUTRAL_MUSCLES.has(slug)) return null
    const group = groups.find((listed) => listed.slug === slug)
    return group ? figureStateOf(group) : 'neutral'
  }
  const select = (event: MouseEvent<SVGSVGElement>) => {
    const slug = (event.target as Element).closest('[data-group]')?.getAttribute('data-group')
    if (slug) onSelect?.(slug)
  }
  // Only the figure of the map carries the ids, so a page with snapshots keeps them unique.
  const withIds = onSelect !== undefined
  return (
    <svg
      viewBox="0 0 420 464"
      aria-hidden="true"
      className={`block h-auto w-full ${className}`}
      onClick={onSelect ? select : undefined}
    >
      <defs>
        <pattern
          id={hatchId}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect
            width="6"
            height="6"
            fill="color-mix(in srgb, var(--color-window-cooling) 38%, var(--color-body-base))"
          />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="6"
            stroke="var(--color-window-cooling)"
            strokeWidth="2.6"
          />
        </pattern>
      </defs>
      {VIEWS.map((view) => {
        const regions = [...REGIONS[view]].sort(
          (a, b) => Number(a.key === selectedSlug) - Number(b.key === selectedSlug),
        )
        return (
          <g key={view} transform={`translate(${VIEW_OFFSET[view]} 0)`}>
            <g fill="var(--color-body-base)" {...PLATE_STROKE}>
              {BASE[view].map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            {regions.map(({ key, paths }) => {
              const id = withIds ? `body-${view}-${key}` : undefined
              const state = stateOf(key)
              const drawn = paths.map((d) => <path key={d} d={d} />)
              if (state === null) {
                return (
                  <g key={key} id={id} data-muscle={key} fill={FLAT_FILL.neutral} {...PLATE_STROKE}>
                    {drawn}
                  </g>
                )
              }
              const selected = key === selectedSlug
              return (
                <g
                  key={key}
                  id={id}
                  data-group={key}
                  data-state={state}
                  data-selected={selected ? '' : undefined}
                  fill={state === 'cooling' ? `url(#${hatchId})` : FLAT_FILL[state]}
                  {...PLATE_STROKE}
                  stroke={selected ? 'var(--color-label)' : PLATE_STROKE.stroke}
                  strokeWidth={selected ? 2.6 : PLATE_STROKE.strokeWidth}
                  className={onSelect ? 'cursor-pointer' : undefined}
                >
                  {drawn}
                </g>
              )
            })}
          </g>
        )
      })}
      {VIEWS.map((view) => (
        <text
          key={view}
          x={VIEW_OFFSET[view] + FIGURE_WIDTH / 2}
          y="459"
          textAnchor="middle"
          fill="var(--color-label-secondary)"
          fontSize="13"
          fontWeight="600"
        >
          {view === 'front' ? 'Frente' : 'Costas'}
        </text>
      ))}
    </svg>
  )
}
