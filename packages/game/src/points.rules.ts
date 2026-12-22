import { GAME_CONFIG, type GameConfig } from './game.config.ts'

// What the set did; reps or seconds is null for the other kind of exercise, and rpeTenths is
// null or absent on a set with no RPE.
export type SetMeasure = {
  loadG: number
  reps: number | null
  seconds: number | null
  rpeTenths?: number | null
}

// The plan frozen in the set when it was recorded (ADR-033); targetRpeTenths is null or absent
// with no target RPE.
export type SetPlan = {
  plannedLoadG: number
  targetReps: number | null
  targetSeconds: number | null
  targetRpeTenths?: number | null
}

const FULL_EFFORT_PERMILLE = 1000

type EffortConfig = Pick<
  GameConfig,
  'effortToleranceRpeTenths' | 'effortPermilleLostPerRpeTenth' | 'minEffortPermille'
>

// DC-13 of F21: the share of the points a set keeps by its RPE against the target. A set with
// no RPE or no target, as those recorded before F21, keeps them all, and going above the target
// adds nothing.
export function effortPermilleOf(
  done: SetMeasure,
  plan: SetPlan | null,
  config: EffortConfig = GAME_CONFIG,
): number {
  const rpeTenths = done.rpeTenths ?? null
  const targetRpeTenths = plan?.targetRpeTenths ?? null
  if (rpeTenths === null || targetRpeTenths === null) return FULL_EFFORT_PERMILLE
  const belowToleranceTenths = targetRpeTenths - rpeTenths - config.effortToleranceRpeTenths
  if (belowToleranceTenths <= 0) return FULL_EFFORT_PERMILLE
  return Math.max(
    config.minEffortPermille,
    FULL_EFFORT_PERMILLE - belowToleranceTenths * config.effortPermilleLostPerRpeTenth,
  )
}

type Volumes = { doneVolume: number; plannedVolume: number }

// Decision D57: load × reps, the reps alone with a planned load of 0, the seconds of a timed set.
// A set with no plan, or a plan of the other kind, counts as meeting the plan (ADR-033).
function volumesOf(done: SetMeasure, plan: SetPlan | null): Volumes | null {
  if (plan === null) return null
  if (plan.targetSeconds !== null) {
    return done.seconds === null
      ? null
      : { doneVolume: done.seconds, plannedVolume: plan.targetSeconds }
  }
  if (plan.targetReps === null || done.reps === null) return null
  if (plan.plannedLoadG === 0) return { doneVolume: done.reps, plannedVolume: plan.targetReps }
  return {
    doneVolume: done.loadG * done.reps,
    plannedVolume: plan.plannedLoadG * plan.targetReps,
  }
}

type RatioConfig = Pick<GameConfig, 'maxPlanPercent'> & EffortConfig

// The done ÷ planned ratio as a fraction of integers, capped at maxPlanPercent and times the
// effort factor: the ratio is cappedVolume ÷ (plannedVolume × 100). A set with no plan counts as
// meeting it. The effort fraction is reduced (7/8 for 875 permille) to stay a safe integer.
export function planRatioOf(
  done: SetMeasure,
  plan: SetPlan | null,
  config: RatioConfig = GAME_CONFIG,
): { cappedVolume: number; plannedVolume: number } {
  const volumes = volumesOf(done, plan) ?? { doneVolume: 1, plannedVolume: 1 }
  const effortPermille = effortPermilleOf(done, plan, config)
  const divisor = greatestCommonDivisor(effortPermille, FULL_EFFORT_PERMILLE)
  const cappedVolume = Math.min(
    volumes.doneVolume * 100,
    volumes.plannedVolume * config.maxPlanPercent,
  )
  return {
    cappedVolume: cappedVolume * (effortPermille / divisor),
    plannedVolume: volumes.plannedVolume * (FULL_EFFORT_PERMILLE / divisor),
  }
}

function greatestCommonDivisor(a: number, b: number): number {
  return b === 0 ? a : greatestCommonDivisor(b, a % b)
}

type PointsConfig = Pick<GameConfig, 'setPointsAtPlan'> & RatioConfig

// Decision D41: the points at plan times the done ÷ planned ratio, up to the double, times the
// multiplier. Only integers until the single division, so the API and the phone round alike.
export function setPointsOf(
  done: SetMeasure,
  plan: SetPlan | null,
  multiplierPercent: number,
  config: PointsConfig = GAME_CONFIG,
): number {
  const { cappedVolume, plannedVolume } = planRatioOf(done, plan, config)
  return Math.round(
    (config.setPointsAtPlan * cappedVolume * multiplierPercent) / (plannedVolume * 100 * 100),
  )
}

type MultiplierConfig = Pick<
  GameConfig,
  | 'windowPercent'
  | 'outsideWindowPercent'
  | 'welcomeBackPercent'
  | 'muscleMemoryPercent'
  | 'maxMultiplierPercent'
>

// What may double the gain of a group in a set.
export type SetBonuses = { inWindow: boolean; welcomeBack?: boolean; muscleMemory?: boolean }

// Decisions D41, D52, D53 and D63: the double inside the window, in the first training after the
// group cooled and below the best level, the common points otherwise; the bonuses never stack
// beyond the maximum.
export function multiplierPercentOf(
  bonuses: SetBonuses,
  config: MultiplierConfig = GAME_CONFIG,
): number {
  const percents = [
    config.outsideWindowPercent,
    bonuses.inWindow ? config.windowPercent : 0,
    bonuses.welcomeBack ? config.welcomeBackPercent : 0,
    bonuses.muscleMemory ? config.muscleMemoryPercent : 0,
  ]
  return Math.min(Math.max(...percents), config.maxMultiplierPercent)
}

// The points the set shows (D65, decision 1 of US-F10-01): the highest multiplier among the
// bonuses of its primary groups; a secondary group never doubles the set.
export function shownSetPointsOf(
  done: SetMeasure,
  plan: SetPlan | null,
  primaryBonuses: SetBonuses[],
  config: PointsConfig & MultiplierConfig = GAME_CONFIG,
): { points: number; multiplierPercent: number } {
  const multiplierPercent = Math.max(
    multiplierPercentOf({ inWindow: false }, config),
    ...primaryBonuses.map((bonuses) => multiplierPercentOf(bonuses, config)),
  )
  return { points: setPointsOf(done, plan, multiplierPercent, config), multiplierPercent }
}

// Decision D105: the position of a workout in the personal ranking of its period is 1 plus the
// workouts with more points, so a tie shares it, and the workout never counts against itself.
export function rankOf(points: number, periodPoints: number[]): number {
  return 1 + periodPoints.filter((other) => other > points).length
}

export type WindowBounds = { opensAt: string | null; closesAt: string | null }

// The window is half open, as in ADR-031: open at opensAt and already closed at closesAt.
export function isInWindowAt(window: WindowBounds, instantMs: number): boolean {
  if (window.opensAt === null || window.closesAt === null) return false
  return Date.parse(window.opensAt) <= instantMs && instantMs < Date.parse(window.closesAt)
}
