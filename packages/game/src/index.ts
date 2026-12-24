export { coolingLossOf, nextDropAtMsOf, subtractCoolingLoss } from './cooling.rules.ts'
export type { GameConfig, Tier } from './game.config.ts'
export { GAME_CONFIG } from './game.config.ts'
export type { LetterLevel } from './letter-level.rules.ts'
export { letterLevelOf } from './letter-level.rules.ts'
export type { GroupWindowBounds, LetterWindow } from './letter-window.rules.ts'
export { letterWindowOf } from './letter-window.rules.ts'
export type { GainResult, GainRole, GroupProgress } from './level.rules.ts'
export {
  addGroupGain,
  groupGainOf,
  hasMuscleMemory,
  levelCostOf,
  startingProgress,
  tierOf,
} from './level.rules.ts'
export type { OverallLevel, PlannedDay } from './overall-level.rules.ts'
export { letterForGroupOf, overallLevelOf } from './overall-level.rules.ts'
export type { SetBonuses, SetMeasure, SetPlan, WindowBounds } from './points.rules.ts'
export {
  effortPermilleOf,
  isInWindowAt,
  multiplierPercentOf,
  planRatioOf,
  rankOf,
  setPointsOf,
  shownSetPointsOf,
} from './points.rules.ts'
export type { PrescriptionConfig } from './prescription.config.ts'
export { PRESCRIPTION_CONFIG } from './prescription.config.ts'
export type {
  OneRepMax,
  OneRepMaxInput,
  OneRepMaxRange,
  OneRepMaxSource,
  WorkSetInput,
} from './prescription.rules.ts'
export {
  availableOneRepMaxOf,
  comebackLoadGOf,
  comebackOneRepMaxOf,
  estimatedOneRepMaxOf,
  isComebackOf,
  oneRepMaxOf,
  oneRepMaxOfSet,
  prescribedLoadGOf,
  targetLoadGOf,
} from './prescription.rules.ts'
export type { PersonalRecord, RecordSet } from './record.rules.ts'
export {
  isPersonalRecord,
  personalRecordFlags,
  personalRecordsOf,
  recordLoadGFor,
} from './record.rules.ts'
export type { SuggestionDay, SuggestionInput, WindowState } from './suggestion.rules.ts'
export { suggestLetterByWindows, windowStateAt } from './suggestion.rules.ts'
