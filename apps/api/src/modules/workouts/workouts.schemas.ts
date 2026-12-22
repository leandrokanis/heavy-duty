import { z } from '@hono/zod-openapi'
import { ExerciseKindSchema } from '../catalog/catalog.schemas.js'
import { OneRepMaxInputSchema } from '../prescription/prescription.schemas.js'
import { GoalSchema } from '../programs/programs.schemas.js'

export const LoadSourceSchema = z
  .enum(['program', 'last_workout', 'one_rep_max'])
  .openapi('LoadSource')

export const PersonalRecordSchema = z
  .object({
    reps: z.number().int().openapi({ example: 10 }),
    loadG: z.number().int().openapi({ example: 42500 }),
  })
  .openapi('PersonalRecord', {
    description:
      'A personal record of the exercise: the top load for a reps count, or the most reps for a load',
  })

export const LastWarmupSchema = z
  .object({
    warmupNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 20000 }),
    reps: z.number().int().openapi({ example: 10 }),
  })
  .openapi('LastWarmup')

export const TodayExerciseSchema = z
  .object({
    plannedExerciseId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000401' }),
    exercise: z.object({
      id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
      slug: z.string().openapi({ example: 'supino-reto' }),
      name: z.string().openapi({ example: 'Supino reto' }),
      kind: ExerciseKindSchema,
    }),
    sets: z.number().int().openapi({ example: 3 }),
    targetReps: z.number().int().nullable().openapi({ example: 10 }),
    targetSeconds: z.number().int().nullable().openapi({ example: null }),
    restSeconds: z.number().int().openapi({ example: 90 }),
    plannedLoadG: z.number().int().openapi({ example: 40000 }),
    loadG: z.number().int().openapi({ example: 42500 }),
    loadSource: LoadSourceSchema,
    muscleGroups: z.array(
      z.object({
        slug: z.string().openapi({ example: 'chest' }),
        name: z.string().openapi({ example: 'peito' }),
      }),
    ),
    records: z.array(PersonalRecordSchema).openapi({
      description:
        'Personal records of the exercise over the whole history, by exercise; empty for a timed exercise',
    }),
    secondaryMuscleGroups: z.array(
      z.object({
        slug: z.string().openapi({ example: 'triceps' }),
        name: z.string().openapi({ example: 'tríceps' }),
      }),
    ),
    targetRpeTenths: z.number().int().nullable().openapi({ example: 70 }),
    oneRepMaxMinPermille: z.number().int().nullable().openapi({ example: 750 }),
    oneRepMaxMaxPermille: z.number().int().nullable().openapi({ example: 800 }),
    oneRepMaxInput: OneRepMaxInputSchema.nullable().openapi({
      description:
        'The inputs of the one rep max of a reps exercise, which the phone freezes at the start of the workout to compute the target load with no signal; null for a timed exercise (ADR-043)',
    }),
    warmupSets: z.number().int().openapi({
      example: 2,
      description: 'The warm-up sets before the first work set; 0 for a timed exercise (ADR-044)',
    }),
    lastWarmups: z.array(LastWarmupSchema).openapi({
      description:
        'The warm-up sets of the last workout of the exercise that had any, by warm-up number; each warm-up starts from them (ADR-044)',
    }),
    comeback: z.boolean().openapi({
      description:
        'True when the last work set of the exercise came more than 14 days before now: the load comes reduced to 90% of the one rep max before the pause with a range, or of the load of the last work set without one (ADR-043)',
      example: false,
    }),
  })
  .openapi('TodayExercise')

export const TodayDaySchema = z
  .object({
    letter: z.string().openapi({ example: 'A' }),
    label: z.string().nullable().openapi({ example: 'Superior' }),
    estimatedDurationSeconds: z.number().int().openapi({ example: 675 }),
    exercises: z.array(TodayExerciseSchema),
  })
  .openapi('TodayDay')

export const TodaySchema = z
  .object({
    program: z
      .object({
        id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000301' }),
        name: z.string().openapi({ example: 'Programa 1' }),
        goal: GoalSchema,
      })
      .nullable(),
    suggestedLetter: z.string().nullable().openapi({ example: 'A' }),
    days: z.array(TodayDaySchema),
  })
  .openapi('Today')

export type LoadSource = z.infer<typeof LoadSourceSchema>
export type TodayExercise = z.infer<typeof TodayExerciseSchema>
export type TodayDay = z.infer<typeof TodayDaySchema>
export type Today = z.infer<typeof TodaySchema>

// Domain values (negative load, zero reps, letter, measure by kind) are plain
// numbers and strings here so the service refuses them with their own code.
export const RecordWorkoutSetBodySchema = z
  .object({
    id: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000501' }),
    workout: z.object({
      programId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000301' }),
      letter: z.string().openapi({ example: 'A' }),
      startedAt: z.iso.datetime().openapi({ example: '2026-11-21T18:30:00.000Z' }),
    }),
    plannedExerciseId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000401' }),
    exerciseId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
    setNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 40000 }),
    reps: z.number().int().optional().openapi({ example: 10 }),
    seconds: z.number().int().optional().openapi({ example: 45 }),
    performedAt: z.iso.datetime().openapi({ example: '2026-11-21T18:31:05.000Z' }),
    rpeTenths: z.number().int().nullable().optional().openapi({ example: 80 }),
  })
  .openapi('RecordWorkoutSetBody')

// Domain values stay plain integers here so the service refuses them with their own code.
export const CorrectWorkoutSetBodySchema = z
  .object({
    loadG: z.number().int().openapi({ example: 42500 }),
    reps: z.number().int().optional().openapi({ example: 10 }),
    seconds: z.number().int().optional().openapi({ example: 45 }),
    // Absent keeps the stored RPE; null clears it (addendum to ADR-025).
    rpeTenths: z.number().int().nullable().optional().openapi({ example: 90 }),
  })
  .openapi('CorrectWorkoutSetBody')

export const WorkoutSetSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000501' }),
    workoutId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000601' }),
    exerciseId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
    plannedExerciseId: z
      .string()
      .nullable()
      .openapi({ example: '0193a1b2-0000-7000-8000-000000000401' }),
    setNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 40000 }),
    reps: z.number().int().nullable().openapi({ example: 10 }),
    seconds: z.number().int().nullable().openapi({ example: null }),
    performedAt: z.string().openapi({ example: '2026-11-21T18:31:05.000Z' }),
    rpeTenths: z.number().int().nullable().openapi({ example: 80 }),
  })
  .openapi('WorkoutSet')

// Domain values stay plain integers here so the service refuses them with their own code (ADR-044).
export const RecordWarmupSetBodySchema = z
  .object({
    id: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000701' }),
    workout: z.object({
      programId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000301' }),
      letter: z.string().openapi({ example: 'A' }),
      startedAt: z.iso.datetime().openapi({ example: '2026-11-21T18:30:00.000Z' }),
    }),
    plannedExerciseId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000401' }),
    exerciseId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
    warmupNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 20000 }),
    reps: z.number().int().openapi({ example: 10 }),
    performedAt: z.iso.datetime().openapi({ example: '2026-11-21T18:29:30.000Z' }),
  })
  .openapi('RecordWarmupSetBody')

export const WarmupSetSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000701' }),
    workoutId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000601' }),
    exerciseId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
    plannedExerciseId: z
      .string()
      .nullable()
      .openapi({ example: '0193a1b2-0000-7000-8000-000000000401' }),
    warmupNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 20000 }),
    reps: z.number().int().openapi({ example: 10 }),
    performedAt: z.string().openapi({ example: '2026-11-21T18:29:30.000Z' }),
  })
  .openapi('WarmupSet', {
    description: 'A warm-up set: it counts for nothing in points, volume, windows nor records',
  })

export const WorkoutIdParamsSchema = z.object({
  workoutId: z.uuid().openapi({
    param: { name: 'workoutId', in: 'path' },
    example: '0193a1b2-0000-7000-8000-000000000601',
  }),
})

export const WorkoutSetParamsSchema = z.object({
  workoutId: z.uuid().openapi({
    param: { name: 'workoutId', in: 'path' },
    example: '0193a1b2-0000-7000-8000-000000000601',
  }),
  setId: z.uuid().openapi({
    param: { name: 'setId', in: 'path' },
    example: '0193a1b2-0000-7000-8000-000000000501',
  }),
})

export const WorkoutEndReasonSchema = z
  .enum(['completed', 'ended_early'])
  .openapi('WorkoutEndReason')

// Both fields stay plain strings so the service refuses them with their own code.
export const FinishWorkoutBodySchema = z
  .object({
    finishedAt: z.string().openapi({ example: '2026-11-21T19:20:00.000Z' }),
    endReason: z.string().openapi({ example: 'ended_early' }),
  })
  .openapi('FinishWorkoutBody')

export const WorkoutSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000601' }),
    programId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000301' }),
    letter: z.string().openapi({ example: 'A' }),
    startedAt: z.string().openapi({ example: '2026-11-21T18:30:00.000Z' }),
    finishedAt: z.string().nullable().openapi({ example: '2026-11-21T19:20:00.000Z' }),
    endReason: WorkoutEndReasonSchema.nullable(),
  })
  .openapi('Workout')

// skippedAt stays a plain string so the service refuses it with its own code.
export const RecordWorkoutSkipBodySchema = z
  .object({
    plannedExerciseId: z.uuid().openapi({ example: '0193a1b2-0000-7000-8000-000000000402' }),
    skippedAt: z.string().openapi({ example: '2026-11-21T18:40:00.000Z' }),
  })
  .openapi('RecordWorkoutSkipBody')

export const WorkoutSkipSchema = z
  .object({
    workoutId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000601' }),
    exerciseId: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000202' }),
    plannedExerciseId: z
      .string()
      .nullable()
      .openapi({ example: '0193a1b2-0000-7000-8000-000000000402' }),
    skippedAt: z.string().openapi({ example: '2026-11-21T18:40:00.000Z' }),
  })
  .openapi('WorkoutSkip')

// from and to stay plain strings so the service refuses them with its own code.
export const ListWorkoutsQuerySchema = z.object({
  from: z
    .string()
    .optional()
    .openapi({
      param: { name: 'from', in: 'query' },
      example: '2026-11-09T03:00:00.000Z',
    }),
  to: z
    .string()
    .optional()
    .openapi({
      param: { name: 'to', in: 'query' },
      example: '2026-11-16T03:00:00.000Z',
    }),
})

export const ExerciseSummarySchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000201' }),
    slug: z.string().openapi({ example: 'supino-reto' }),
    name: z.string().openapi({ example: 'Supino reto' }),
    kind: ExerciseKindSchema,
  })
  .openapi('ExerciseSummary')

export const HistorySetSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000501' }),
    setNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 40000 }),
    reps: z.number().int().nullable().openapi({ example: 10 }),
    seconds: z.number().int().nullable().openapi({ example: null }),
    performedAt: z.string().openapi({ example: '2026-11-21T18:31:05.000Z' }),
    correctedAt: z.string().nullable().openapi({ example: null }),
    rpeTenths: z.number().int().nullable().openapi({ example: 90 }),
    targetRpeTenths: z.number().int().nullable().openapi({ example: 80 }),
  })
  .openapi('HistorySet')

export const HistoryWarmupSetSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000701' }),
    warmupNumber: z.number().int().openapi({ example: 1 }),
    loadG: z.number().int().openapi({ example: 20000 }),
    reps: z.number().int().openapi({ example: 10 }),
    performedAt: z.string().openapi({ example: '2026-11-21T18:29:30.000Z' }),
  })
  .openapi('HistoryWarmupSet')

export const HistoryExerciseSchema = z
  .object({
    exercise: ExerciseSummarySchema,
    sets: z.array(HistorySetSchema).openapi({ description: 'The work sets, by set number' }),
    warmupSets: z.array(HistoryWarmupSetSchema).openapi({
      description: 'The warm-up sets, by warm-up number, apart from the work sets (ADR-044)',
    }),
  })
  .openapi('HistoryExercise')

export const HistoryWorkoutSchema = z
  .object({
    id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000601' }),
    program: z.object({
      id: z.string().openapi({ example: '0193a1b2-0000-7000-8000-000000000301' }),
      name: z.string().openapi({ example: 'Programa 1' }),
    }),
    letter: z.string().openapi({ example: 'A' }),
    label: z.string().nullable().openapi({ example: 'Superior' }),
    startedAt: z.string().openapi({ example: '2026-11-21T18:30:00.000Z' }),
    finishedAt: z.string().nullable().openapi({ example: '2026-11-21T19:20:00.000Z' }),
    endReason: WorkoutEndReasonSchema.nullable(),
    exercises: z.array(HistoryExerciseSchema),
    leftOut: z.array(ExerciseSummarySchema),
  })
  .openapi('HistoryWorkout')

export const WorkoutHistorySchema = z
  .object({ workouts: z.array(HistoryWorkoutSchema) })
  .openapi('WorkoutHistory')

// Optional free strings, so a missing or empty value reaches the service and gets its domain error.
export const RemoveWorkoutInputSchema = z.object({
  workoutId: z.string().optional(),
  confirmationCode: z.string().optional(),
})

export const WorkoutRemovalSchema = z.object({
  applied: z.boolean(),
  confirmationCode: z.string().nullable(),
  workout: HistoryWorkoutSchema,
})

export const EditWorkoutSetInputSchema = z.object({
  workoutId: z.string().optional(),
  setId: z.string().optional(),
  loadG: z.number().int().optional(),
  reps: z.number().int().optional(),
  seconds: z.number().int().optional(),
  rpeTenths: z.number().int().nullable().optional(),
  confirmationCode: z.string().optional(),
})

export const SetValuesSchema = z.object({
  loadG: z.number().int(),
  reps: z.number().int().nullable(),
  seconds: z.number().int().nullable(),
  rpeTenths: z.number().int().nullable(),
})

export const WorkoutSetEditSchema = z.object({
  applied: z.boolean(),
  confirmationCode: z.string().nullable(),
  workout: z.object({ id: z.string(), letter: z.string(), startedAt: z.string() }),
  exercise: ExerciseSummarySchema,
  set: z.object({ id: z.string(), setNumber: z.number().int() }),
  before: SetValuesSchema,
  after: SetValuesSchema,
})

export type EditWorkoutSetInput = z.infer<typeof EditWorkoutSetInputSchema>
export type WorkoutSetEdit = z.infer<typeof WorkoutSetEditSchema>
export type RemoveWorkoutInput = z.infer<typeof RemoveWorkoutInputSchema>
export type WorkoutRemoval = z.infer<typeof WorkoutRemovalSchema>
export type ListWorkoutsQuery = z.infer<typeof ListWorkoutsQuerySchema>
export type ExerciseSummary = z.infer<typeof ExerciseSummarySchema>
export type HistorySet = z.infer<typeof HistorySetSchema>
export type HistoryWarmupSet = z.infer<typeof HistoryWarmupSetSchema>
export type LastWarmup = z.infer<typeof LastWarmupSchema>
export type HistoryExercise = z.infer<typeof HistoryExerciseSchema>
export type HistoryWorkout = z.infer<typeof HistoryWorkoutSchema>
export type WorkoutHistory = z.infer<typeof WorkoutHistorySchema>

export type RecordWorkoutSetBody = z.infer<typeof RecordWorkoutSetBodySchema>
export type CorrectWorkoutSetBody = z.infer<typeof CorrectWorkoutSetBodySchema>
export type WorkoutSet = z.infer<typeof WorkoutSetSchema>
export type RecordWarmupSetBody = z.infer<typeof RecordWarmupSetBodySchema>
export type WarmupSet = z.infer<typeof WarmupSetSchema>
export type FinishWorkoutBody = z.infer<typeof FinishWorkoutBodySchema>
export type WorkoutEndReason = z.infer<typeof WorkoutEndReasonSchema>
export type Workout = z.infer<typeof WorkoutSchema>
export type RecordWorkoutSkipBody = z.infer<typeof RecordWorkoutSkipBodySchema>
export type WorkoutSkip = z.infer<typeof WorkoutSkipSchema>
