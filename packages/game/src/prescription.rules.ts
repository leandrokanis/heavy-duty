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

// The target load of the first set of an exercise with a range and a one rep max; null otherwise,
// and the load follows the last workout or the program (ADR-043).
export function prescribedLoadGOf(
  range: OneRepMaxRange,
  input: OneRepMaxInput | null,
  referenceMs: number,
  config: PrescriptionConfig,
): number | null {
  const { oneRepMaxMinPermille: min, oneRepMaxMaxPermille: max } = range
  if (min === null || max === null || input === null) return null
  const oneRepMaxG = availableOneRepMaxOf(input, referenceMs, config)
  return oneRepMaxG === null ? null : targetLoadGOf(oneRepMaxG, min, max, config)
}
