import { PRESCRIPTION_CONFIG } from '@heavy-duty/game'
import { formatLoadKg, formatRpe, formatTenths } from './format'

export type AdjustField = 'loadG' | 'reps' | 'seconds' | 'rpeTenths'

// The load step is the one of the target load, so a drag lands on the steps of the range (ADR-043).
export const DRAG_STEPS: Record<AdjustField, number> = {
  loadG: PRESCRIPTION_CONFIG.loadStepG,
  reps: 1,
  seconds: 5,
  rpeTenths: 5,
}

export const MINIMUMS: Record<AdjustField, number> = {
  loadG: 0,
  reps: 1,
  seconds: 1,
  rpeTenths: 10,
}

// Only the RPE has a top (DC-14); the others stop at the safe integer the API takes.
export const MAXIMUMS: Record<AdjustField, number> = {
  loadG: Number.MAX_SAFE_INTEGER,
  reps: Number.MAX_SAFE_INTEGER,
  seconds: Number.MAX_SAFE_INTEGER,
  rpeTenths: 100,
}

// An empty RPE takes RPE 8 on the first step of the drag, either way (DC-05).
export const EMPTY_RPE_START_TENTHS = 80

// Integer math in the smallest unit; the sum stops at the minimum and at the maximum.
export function adjustValue(field: AdjustField, value: number, steps: number): number {
  const adjusted = value + steps * DRAG_STEPS[field]
  return Math.min(MAXIMUMS[field], Math.max(MINIMUMS[field], adjusted))
}

// Rounds half a step away from zero, so the same drag up or down moves the same number of steps.
export function stepsFromDrag(deltaY: number, stepPx: number): number {
  return Math.sign(deltaY) * Math.round(Math.abs(deltaY) / stepPx) + 0
}

export function formatFieldValue(field: AdjustField, value: number): string {
  if (field === 'loadG') return formatLoadKg(value)
  if (field === 'rpeTenths') return formatTenths(value)
  return String(value)
}

const UNIT_WORDS: Record<
  Exclude<AdjustField, 'rpeTenths'>,
  { singular: string; plural: string }
> = {
  loadG: { singular: 'quilo', plural: 'quilos' },
  reps: { singular: 'repetição', plural: 'repetições' },
  seconds: { singular: 'segundo', plural: 'segundos' },
}

const UNIT_SIZES: Record<Exclude<AdjustField, 'rpeTenths'>, number> = {
  loadG: 1_000,
  reps: 1,
  seconds: 1,
}

// The spoken value takes the singular from 1 up to below 2, as the standard Portuguese does.
export function valueTextOf(field: AdjustField, value: number): string {
  if (field === 'rpeTenths') return formatRpe(value)
  const unit = UNIT_SIZES[field]
  const { singular, plural } = UNIT_WORDS[field]
  const word = value >= unit && value < 2 * unit ? singular : plural
  return `${formatFieldValue(field, value)} ${word}`
}
