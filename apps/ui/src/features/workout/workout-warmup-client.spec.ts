import { describe, expect, it, vi } from 'vitest'
import { pendingWarmupBody } from '@/sync/test-sets'
import type { SendOutcome } from './workout-set.types'
import { postWorkoutWarmupSet } from './workout-warmup-client'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'

function json(status: number, body: unknown = {}) {
  return new Response(JSON.stringify(body), { status })
}

describe('Given a warm-up set to send', () => {
  describe('When postWorkoutWarmupSet is called', () => {
    it('Then should POST the body as JSON to the warm-up sets of the workout', async () => {
      const fetchMock = vi.fn(async () => json(201))
      vi.stubGlobal('fetch', fetchMock)
      const body = pendingWarmupBody()

      await postWorkoutWarmupSet(WORKOUT_ID, body)

      expect(fetchMock).toHaveBeenCalledWith(`/api/workouts/${WORKOUT_ID}/warmup-sets`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'same-origin',
        signal: expect.any(AbortSignal),
      })
    })
  })

  describe.each<{ status: number; outcome: SendOutcome }>([
    { status: 200, outcome: { status: 'confirmed' } },
    { status: 201, outcome: { status: 'confirmed' } },
    {
      status: 409,
      outcome: { status: 'rejected', code: 'warmup_after_work_set', message: 'Dado inválido' },
    },
    {
      status: 422,
      outcome: { status: 'rejected', code: 'planned_exercise_not_found', message: 'Dado inválido' },
    },
    { status: 500, outcome: { status: 'retry' } },
  ])('When the API answers $status', ({ status, outcome }) => {
    it(`Then should return ${outcome.status}`, async () => {
      const body =
        outcome.status === 'rejected' ? { code: outcome.code, message: outcome.message } : {}
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => json(status, body)),
      )

      expect(await postWorkoutWarmupSet(WORKOUT_ID, pendingWarmupBody())).toEqual(outcome)
    })
  })
})
