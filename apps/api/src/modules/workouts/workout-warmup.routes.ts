import { createRoute, type OpenAPIHono } from '@hono/zod-openapi'
import type { Database } from '../../db/connection.js'
import { createRouter, ErrorSchema, UNAUTHENTICATED_RESPONSE } from '../../http/errors.js'
import { recordWarmupSet } from './workout-warmup.service.js'
import {
  RecordWarmupSetBodySchema,
  WarmupSetSchema,
  WorkoutIdParamsSchema,
} from './workouts.schemas.js'

const errorContent = { 'application/json': { schema: ErrorSchema } }
const warmupSetContent = { 'application/json': { schema: WarmupSetSchema } }

const recordWarmupSetRoute = createRoute({
  method: 'post',
  path: '/api/workouts/{workoutId}/warmup-sets',
  tags: ['workouts'],
  summary:
    'Record a warm-up set with the id generated on the phone, before the first work set of the exercise; the first item of a workout creates the workout. Sending the same id with the same values again records nothing new. Warm-up sets count for nothing in points, volume, windows nor records',
  request: {
    params: WorkoutIdParamsSchema,
    body: {
      required: true,
      content: { 'application/json': { schema: RecordWarmupSetBodySchema } },
    },
  },
  responses: {
    200: {
      description: 'A warm-up set with this id already exists with the same values; the stored one',
      content: warmupSetContent,
    },
    201: {
      description: 'The recorded warm-up set; the workout was created if it did not exist',
      content: warmupSetContent,
    },
    400: {
      description:
        'Body outside the schema (invalid_request), letter other than A to Z (program_day_letter_invalid), negative load (warmup_set_load_invalid), reps below 1 (warmup_set_reps_invalid), warm-up number below 1 (warmup_set_number_invalid), exercise other than the one of the planned exercise (workout_set_exercise_mismatch) or a timed exercise (warmup_set_kind_invalid)',
      content: errorContent,
    },
    401: UNAUTHENTICATED_RESPONSE,
    403: {
      description: 'Origin other than the app origin (forbidden_origin)',
      content: errorContent,
    },
    409: {
      description:
        'The workout id exists with another program, letter or start (workout_conflict), the warm-up id exists with other values or in another workout (warmup_set_id_conflict), the workout already has a work set of the exercise (warmup_after_work_set) or already has this warm-up number for the exercise (warmup_set_duplicated)',
      content: errorContent,
    },
    422: {
      description:
        'No such program (program_not_found), no such letter in the program (program_day_not_found) or no such planned exercise in the letter (planned_exercise_not_found)',
      content: errorContent,
    },
    500: { description: 'Unexpected error', content: errorContent },
  },
})

export function createWorkoutWarmupRoutes(db: Database): OpenAPIHono {
  const routes = createRouter()

  routes.openapi(recordWarmupSetRoute, (c) => {
    const { warmup, created } = recordWarmupSet(
      db,
      c.req.valid('param').workoutId,
      c.req.valid('json'),
    )
    return created ? c.json(warmup, 201) : c.json(warmup, 200)
  })

  return routes
}
