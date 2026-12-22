import { postWithOutcome } from './post-with-outcome'
import type { SendOutcome } from './workout-set.types'
import type { RecordWarmupSetBody } from './workout-warmup.types'

const REJECTED_STATUSES: ReadonlySet<number> = new Set([400, 409, 422])

// As the set: only a domain refusal (400, 409, 422) leaves the queue unsent (ADR-044).
export function postWorkoutWarmupSet(
  workoutId: string,
  body: RecordWarmupSetBody,
): Promise<SendOutcome> {
  return postWithOutcome({
    path: `/api/workouts/${workoutId}/warmup-sets`,
    body,
    rejectedStatuses: REJECTED_STATUSES,
    defaultRejectionMessage: 'A API recusou o aquecimento.',
  })
}
