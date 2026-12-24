import type { WindowBounds } from './points.rules.ts'
import type { WindowState } from './suggestion.rules.ts'

// The window of one group, with the last workout that set it, as the API returns it.
export type GroupWindowBounds = WindowBounds & { lastTrainedAt: string | null }

// restStartMs is where the rest before the opening starts, for the bar until it opens.
export type LetterWindow =
  | { state: 'none' }
  | {
      state: Exclude<WindowState, 'none'>
      restStartMs: number
      opensAtMs: number
      closesAtMs: number
    }

// Half open, as windowStateAt: open at the opening and already closed at the closing.
function stateAt(
  opensAtMs: number,
  closesAtMs: number,
  nowMs: number,
): Exclude<WindowState, 'none'> {
  if (nowMs < opensAtMs) return 'resting'
  if (nowMs < closesAtMs) return 'open'
  return 'cooling'
}

// The k-th smallest instant, counted from 1.
function kthOf(instants: readonly number[], k: number): number {
  return [...instants].sort((first, second) => first - second)[k - 1] as number
}

// Decision D115: the window of the letter opens when most of its primary groups have entered their
// windows and closes when most have left them, so it opens at the k-th opening and closes at the
// k-th closing, with k more than half the groups. With fewer groups trained, there is no window.
export function letterWindowOf(
  groupSlugs: readonly string[],
  windowsBySlug: Readonly<Record<string, GroupWindowBounds>>,
  nowMs: number,
): LetterWindow {
  const slugs = [...new Set(groupSlugs)]
  const majority = Math.floor(slugs.length / 2) + 1
  const trained = slugs.flatMap((slug) => {
    const window = windowsBySlug[slug]
    if (!window?.lastTrainedAt || !window.opensAt || !window.closesAt) return []
    return [
      {
        trainedMs: Date.parse(window.lastTrainedAt),
        opensMs: Date.parse(window.opensAt),
        closesMs: Date.parse(window.closesAt),
      },
    ]
  })
  if (trained.length < majority) return { state: 'none' }
  const opensAtMs = kthOf(
    trained.map(({ opensMs }) => opensMs),
    majority,
  )
  const closesAtMs = kthOf(
    trained.map(({ closesMs }) => closesMs),
    majority,
  )
  return {
    state: stateAt(opensAtMs, closesAtMs, nowMs),
    restStartMs: kthOf(
      trained.map(({ trainedMs }) => trainedMs),
      majority,
    ),
    opensAtMs,
    closesAtMs,
  }
}
