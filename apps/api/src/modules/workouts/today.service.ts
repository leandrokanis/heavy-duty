import {
  comebackLoadGOf,
  isComebackOf,
  PRESCRIPTION_CONFIG,
  personalRecordsOf,
  prescribedLoadGOf,
} from '@heavy-duty/game'
import type { Database } from '../../db/connection.js'
import { oneRepMaxInputOf } from '../prescription/one-rep-max.service.js'
import {
  findActiveProgramRow,
  listPlannedExerciseRows,
  listProgramDayRows,
} from '../programs/program.repository.js'
import {
  findLastLoadG,
  findLastWorkoutLetter,
  listLastWarmupsByExercise,
  listPrimaryGroupsByExercise,
  listRepsSetsByExercise,
  listSecondaryGroupsByExercise,
} from './today.repository.js'
import { estimateDurationSeconds, suggestLetter } from './today.rules.js'
import type { LoadSource, Today, TodayDay, TodayExercise } from './workouts.schemas.js'

// now is the instant of the reading: the list of letters shows the target load of now, and the
// workout screen computes it again with the start of the workout (ADR-043).
export function getToday(db: Database, now: Date): Today {
  const program = findActiveProgramRow(db)
  if (!program) {
    return { program: null, suggestedLetter: null, days: [] }
  }
  const dayRows = listProgramDayRows(db, [program.id])
  const plannedRows = listPlannedExerciseRows(
    db,
    dayRows.map((day) => day.id),
  )
  const lastLoads = new Map<string, number | undefined>()
  for (const planned of plannedRows) {
    if (!lastLoads.has(planned.exercise.id)) {
      lastLoads.set(planned.exercise.id, findLastLoadG(db, planned.exercise.id))
    }
  }
  const exerciseIds = plannedRows.map((planned) => planned.exercise.id)
  const groupsByExercise = listPrimaryGroupsByExercise(db, exerciseIds)
  const secondaryGroupsByExercise = listSecondaryGroupsByExercise(db, exerciseIds)
  const repsSets = listRepsSetsByExercise(db, exerciseIds)
  const lastWarmups = listLastWarmupsByExercise(db, exerciseIds)
  const oneRepMaxInputs = new Map(
    plannedRows
      .filter((planned) => planned.exercise.kind === 'reps')
      .map((planned) => [planned.exercise.id, oneRepMaxInputOf(db, planned.exercise.id)]),
  )
  const days = dayRows.map((day): TodayDay => {
    const exercises = plannedRows
      .filter((planned) => planned.programDayId === day.id)
      .map((planned): TodayExercise => {
        const lastLoadG = lastLoads.get(planned.exercise.id)
        const oneRepMaxInput = oneRepMaxInputs.get(planned.exercise.id) ?? null
        const targetLoadG = prescribedLoadGOf(
          planned,
          oneRepMaxInput,
          now.getTime(),
          PRESCRIPTION_CONFIG,
        )
        const comeback =
          oneRepMaxInput !== null &&
          isComebackOf(oneRepMaxInput.workSets, now.getTime(), PRESCRIPTION_CONFIG)
        // The phone takes the same last work set, from the inputs it freezes at "Começar".
        const lastWorkSet = oneRepMaxInput?.workSets.at(-1)
        const lastWorkoutLoadG =
          comeback && lastWorkSet !== undefined
            ? comebackLoadGOf(lastWorkSet.loadG, PRESCRIPTION_CONFIG)
            : lastLoadG
        const loadSource: LoadSource =
          targetLoadG !== null
            ? 'one_rep_max'
            : lastLoadG === undefined
              ? 'program'
              : 'last_workout'
        return {
          plannedExerciseId: planned.id,
          exercise: planned.exercise,
          sets: planned.sets,
          targetReps: planned.targetReps,
          targetSeconds: planned.targetSeconds,
          restSeconds: planned.restSeconds,
          plannedLoadG: planned.loadG,
          loadG: targetLoadG ?? lastWorkoutLoadG ?? planned.loadG,
          loadSource,
          muscleGroups: groupsByExercise.get(planned.exercise.id) ?? [],
          records: personalRecordsOf(repsSets.get(planned.exercise.id) ?? []),
          secondaryMuscleGroups: secondaryGroupsByExercise.get(planned.exercise.id) ?? [],
          targetRpeTenths: planned.targetRpeTenths,
          oneRepMaxMinPermille: planned.oneRepMaxMinPermille,
          oneRepMaxMaxPermille: planned.oneRepMaxMaxPermille,
          oneRepMaxInput,
          warmupSets: planned.warmupSets,
          lastWarmups: lastWarmups.get(planned.exercise.id) ?? [],
          comeback,
        }
      })
    return {
      letter: day.letter,
      label: day.label,
      estimatedDurationSeconds: estimateDurationSeconds(exercises),
      exercises,
    }
  })
  return {
    program: { id: program.id, name: program.name, goal: program.goal },
    suggestedLetter: suggestLetter(days, findLastWorkoutLetter(db, program.id)),
    days,
  }
}
