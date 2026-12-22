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

// The informed one rep max counts only while no work set came before the reference (ADR-043).
export function availableOneRepMaxOf(input: OneRepMaxInput, referenceMs: number): number | null {
  const hasPastWorkSet = input.workSets.some((set) => Date.parse(set.performedAt) < referenceMs)
  return hasPastWorkSet ? null : input.informedG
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
  const oneRepMaxG = availableOneRepMaxOf(input, referenceMs)
  return oneRepMaxG === null ? null : targetLoadGOf(oneRepMaxG, min, max, config)
}
