import type { PrescriptionConfig } from './prescription.config.ts'

// A work set of a reps exercise as the one rep max reads it; rpeTenths is null on a set with no RPE.
export type WorkSetInput = {
  performedAt: string
  loadG: number
  reps: number
  rpeTenths: number | null
}

// What the one rep max of an exercise is taken from: the informed value and the recent work sets.
export type OneRepMaxInput = {
  informedG: number | null
  workSets: WorkSetInput[]
}

const MAX_RPE_TENTHS = 100

// Epley with the reps in reserve, in tenths of a rep so a half RPE stays an integer; a set with no
// RPE counts as RPE 10, which keeps the estimate at or below the real one (ADR-043).
export function oneRepMaxOfSet(set: WorkSetInput, config: PrescriptionConfig): number | null {
  if (set.loadG <= 0) return null
  const repsToFailureTenths = 10 * set.reps + MAX_RPE_TENTHS - (set.rpeTenths ?? MAX_RPE_TENTHS)
  if (repsToFailureTenths > 10 * config.maxRepsToFailure) return null
  if (repsToFailureTenths <= 10) return set.loadG
  return roundedDivision(set.loadG * (300 + repsToFailureTenths), 300)
}

const DAY_MS = 86_400_000

// The weighted mean of the sets before the reference inside the recent window: a set weighs the
// window days minus its age in whole days, so newer sets weigh more without Math.exp (ADR-043).
export function estimatedOneRepMaxOf(
  workSets: WorkSetInput[],
  referenceMs: number,
  config: PrescriptionConfig,
): number | null {
  return estimateOf(workSets, referenceMs, config)?.oneRepMaxG ?? null
}

function estimateOf(
  workSets: WorkSetInput[],
  referenceMs: number,
  config: PrescriptionConfig,
): { oneRepMaxG: number; setCount: number } | null {
  let weightedSumG = 0
  let totalWeight = 0
  let setCount = 0
  for (const set of workSets) {
    const ageMs = referenceMs - Date.parse(set.performedAt)
    if (ageMs <= 0) continue
    const weight = config.recentWindowDays - Math.floor(ageMs / DAY_MS)
    const oneRepMaxG = weight > 0 ? oneRepMaxOfSet(set, config) : null
    if (oneRepMaxG === null) continue
    weightedSumG += weight * oneRepMaxG
    totalWeight += weight
    setCount += 1
  }
  if (setCount === 0) return null
  return { oneRepMaxG: roundedDivision(weightedSumG, totalWeight), setCount }
}

function roundedDivision(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator))
}

export type OneRepMaxSource = 'sets' | 'informed'

// The one rep max in use and where it comes from; setCount is the number of sets in the estimate.
export type OneRepMax = { oneRepMaxG: number; source: OneRepMaxSource; setCount: number }

// The estimate by the recent sets comes first; the informed one rep max counts only while no work
// set came before the reference (ADR-043).
export function oneRepMaxOf(
  input: OneRepMaxInput,
  referenceMs: number,
  config: PrescriptionConfig,
): OneRepMax | null {
  const estimate = estimateOf(input.workSets, referenceMs, config)
  if (estimate !== null) return { ...estimate, source: 'sets' }
  const hasPastWorkSet = input.workSets.some((set) => Date.parse(set.performedAt) < referenceMs)
  if (hasPastWorkSet || input.informedG === null) return null
  return { oneRepMaxG: input.informedG, source: 'informed', setCount: 0 }
}

export function availableOneRepMaxOf(
  input: OneRepMaxInput,
  referenceMs: number,
  config: PrescriptionConfig,
): number | null {
  return oneRepMaxOf(input, referenceMs, config)?.oneRepMaxG ?? null
}

function lastWorkSetMsBefore(workSets: WorkSetInput[], referenceMs: number): number | null {
  const pastMs = workSets
    .map((set) => Date.parse(set.performedAt))
    .filter((performedAtMs) => performedAtMs < referenceMs)
  return pastMs.length === 0 ? null : Math.max(...pastMs)
}

// A comeback: the exercise has work sets, and the last one came more than pauseDays before the
// reference; sets of the workout itself do not count (ADR-043).
export function isComebackOf(
  workSets: WorkSetInput[],
  referenceMs: number,
  config: PrescriptionConfig,
): boolean {
  const lastMs = lastWorkSetMsBefore(workSets, referenceMs)
  return lastMs !== null && referenceMs - lastMs > config.pauseDays * DAY_MS
}

// The estimate at the last work set before the reference, that set included: a long pause still
// has a one rep max to come back from (ADR-043).
function oneRepMaxBeforePauseOf(
  workSets: WorkSetInput[],
  referenceMs: number,
  config: PrescriptionConfig,
): number | null {
  const lastMs = lastWorkSetMsBefore(workSets, referenceMs)
  return lastMs === null ? null : estimatedOneRepMaxOf(workSets, lastMs + 1, config)
}

// The one rep max of a comeback: comebackLoadPercent of the one rep max before the pause until the
// first work set of the workout; then the equal-weight mean of the sets of the workout, with no cut
// and never above the one rep max before the pause.
export function comebackOneRepMaxOf(
  input: OneRepMaxInput,
  workoutSets: WorkSetInput[],
  referenceMs: number,
  config: PrescriptionConfig,
): number | null {
  const beforePauseG = oneRepMaxBeforePauseOf(input.workSets, referenceMs, config)
  if (beforePauseG === null) return null
  const workoutOneRepMaxes = workoutSets.flatMap((set) => {
    const oneRepMaxG = oneRepMaxOfSet(set, config)
    return oneRepMaxG === null ? [] : [oneRepMaxG]
  })
  if (workoutOneRepMaxes.length === 0) {
    return roundedDivision(beforePauseG * config.comebackLoadPercent, 100)
  }
  const sumG = workoutOneRepMaxes.reduce((sum, oneRepMaxG) => sum + oneRepMaxG, 0)
  return Math.min(beforePauseG, roundedDivision(sumG, workoutOneRepMaxes.length))
}

// The first load of a comeback with no range: comebackLoadPercent of the last load, down to the step.
export function comebackLoadGOf(lastLoadG: number, config: PrescriptionConfig): number {
  const stepPercentG = config.loadStepG * 100
  return Math.floor((lastLoadG * config.comebackLoadPercent) / stepPercentG) * config.loadStepG
}

// The lowest load step inside the range of the one rep max; with no step inside, the step nearest
// to the middle of the range. Integer math with a single division keeps the API and the phone equal.
export function targetLoadGOf(
  oneRepMaxG: number,
  minPermille: number,
  maxPermille: number,
  config: PrescriptionConfig,
): number {
  const stepPermilleG = config.loadStepG * 1000
  const lowestSteps = Math.ceil((oneRepMaxG * minPermille) / stepPermilleG)
  if (lowestSteps * stepPermilleG <= oneRepMaxG * maxPermille) return lowestSteps * config.loadStepG
  const middleNumerator = oneRepMaxG * (minPermille + maxPermille)
  const middleDenominator = 2 * stepPermilleG
  const nearestSteps = Math.floor(
    (2 * middleNumerator + middleDenominator) / (2 * middleDenominator),
  )
  return nearestSteps * config.loadStepG
}

// The range of the one rep max of a planned exercise, in permille; both null with no range.
export type OneRepMaxRange = {
  oneRepMaxMinPermille: number | null
  oneRepMaxMaxPermille: number | null
}

// The target load of an exercise with a range and a one rep max; null otherwise, and the load
// follows the last workout or the program (ADR-043). In a comeback, workoutSets are the work sets
// of the exercise already done in the workout, which set the load of the next one.
export function prescribedLoadGOf(
  range: OneRepMaxRange,
  input: OneRepMaxInput | null,
  referenceMs: number,
  config: PrescriptionConfig,
  workoutSets: WorkSetInput[] = [],
): number | null {
  const { oneRepMaxMinPermille: min, oneRepMaxMaxPermille: max } = range
  if (min === null || max === null || input === null) return null
  const oneRepMaxG = isComebackOf(input.workSets, referenceMs, config)
    ? comebackOneRepMaxOf(input, workoutSets, referenceMs, config)
    : availableOneRepMaxOf(input, referenceMs, config)
  return oneRepMaxG === null ? null : targetLoadGOf(oneRepMaxG, min, max, config)
}
