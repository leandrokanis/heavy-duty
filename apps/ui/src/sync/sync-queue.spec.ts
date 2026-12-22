import { describe, expect, it, vi } from 'vitest'
import type { FinishWorkoutBody } from '@/features/workout/workout-finish.types'
import type { SendOutcome } from '@/features/workout/workout-set.types'
import type { RecordWorkoutSkipBody } from '@/features/workout/workout-skip.types'
import { createMemoryQueueStore } from './queue-store'
import type { PendingItem, QueueStore } from './sync.types'
import { createSyncQueue } from './sync-queue'
import { pendingSetBody, pendingWarmupBody } from './test-sets'

const WORKOUT_ID = '0193a1b2-0000-7000-8000-000000000601'
const NOW_MS = Date.UTC(2026, 10, 21, 18, 31, 5)

const CONFIRMED: SendOutcome = { status: 'confirmed' }
const RETRY: SendOutcome = { status: 'retry' }

describe('Given two sets enqueued while send answers retry', () => {
  describe('When send starts answering confirmed and flush runs', () => {
    it('Then should send both sets in registration order with the same id and body and empty the queue', async () => {
      const first = pendingSetBody({ id: 'set-1', setNumber: 1 })
      const second = pendingSetBody({ id: 'set-2', setNumber: 2 })
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, first)
      await queue.enqueue(WORKOUT_ID, second)
      await queue.flush()
      send.mockClear()

      outcome = CONFIRMED
      await queue.flush()

      expect({
        calls: send.mock.calls.map(([item]) => [item.workoutId, item.body]),
        pending: queue.getSnapshot().pending,
      }).toEqual({
        calls: [
          [WORKOUT_ID, first],
          [WORKOUT_ID, second],
        ],
        pending: [],
      })
    })
  })
})

describe('Given a send that has not answered yet', () => {
  describe('When a set is enqueued', () => {
    it('Then the store should already hold the set', async () => {
      const store = createMemoryQueueStore()
      const body = pendingSetBody({ id: 'set-1' })
      const queue = createSyncQueue({
        store,
        send: () => new Promise<SendOutcome>(() => {}),
        now: () => NOW_MS,
      })

      await queue.enqueue(WORKOUT_ID, body)

      expect((await store.load()).pending.map((set) => set.body)).toEqual([body])
    })
  })
})

describe('Given sets A, B and C in the queue', () => {
  describe('When send answers A with 422 planned_exercise_not_found and B with a network failure', () => {
    it('Then A should be rejected with its code and message, B and C should stay queued and C should not be sent', async () => {
      const a = pendingSetBody({ id: 'a' })
      const b = pendingSetBody({ id: 'b' })
      const c = pendingSetBody({ id: 'c' })
      const answers: Record<string, SendOutcome> = {
        a: {
          status: 'rejected',
          code: 'planned_exercise_not_found',
          message: 'exercício não encontrado na letra',
        },
        b: RETRY,
      }
      const send = vi.fn(async ({ id }: PendingItem) => answers[id] ?? RETRY)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      for (const body of [a, b, c]) await queue.enqueue(WORKOUT_ID, body)

      await queue.flush()

      const { pending, rejected } = queue.getSnapshot()
      expect({
        pending: pending.map(({ id }) => id),
        rejected: rejected.map(({ id, code, message }) => ({ id, code, message })),
        sent: [...new Set(send.mock.calls.map(([item]) => item.id))],
      }).toEqual({
        pending: ['b', 'c'],
        rejected: [
          {
            id: 'a',
            code: 'planned_exercise_not_found',
            message: 'exercício não encontrado na letra',
          },
        ],
        sent: ['a', 'b'],
      })
    })
  })
})

describe('Given one set in the queue and a send that has not answered yet', () => {
  describe('When flush is called three times', () => {
    it('Then send should be called once and the three calls should share one promise', async () => {
      const send = vi.fn(() => new Promise<SendOutcome>(() => {}))
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody())

      const flushes = [queue.flush(), queue.flush(), queue.flush()]
      await new Promise((resolve) => setTimeout(resolve, 0))

      expect({ calls: send.mock.calls.length, shared: flushes[0] === flushes[2] }).toEqual({
        calls: 1,
        shared: true,
      })
    })
  })
})

describe('Given a store whose writes fail', () => {
  describe('When a set is enqueued and send answers retry', () => {
    it('Then the snapshot should still count one pending set and the next flush should send it', async () => {
      const failing = async () => {
        throw new Error('QuotaExceededError')
      }
      const store: QueueStore = {
        ...createMemoryQueueStore(),
        add: failing,
        remove: failing,
        reject: failing,
        clearRejected: failing,
      }
      const body = pendingSetBody({ id: 'set-1' })
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store, send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, body)
      await queue.flush()
      const countAfterRetry = queue.getSnapshot().pending.length

      outcome = CONFIRMED
      await queue.flush()

      expect({
        countAfterRetry,
        lastCall: send.mock.calls.map(([item]) => [item.workoutId, item.body]).at(-1),
        pendingAfterConfirm: queue.getSnapshot().pending.length,
      }).toEqual({ countAfterRetry: 1, lastCall: [WORKOUT_ID, body], pendingAfterConfirm: 0 })
    })
  })
})

describe('Given one set of workout W1 and one of workout W2 in the queue', () => {
  describe('When flush runs with the API answering confirmed', () => {
    it('Then each set should be sent to the sets of its own workout, in registration order', async () => {
      const send = vi.fn(async (_item: PendingItem) => CONFIRMED)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      const w1 = pendingSetBody({ id: 'w1-set' })
      const w2 = pendingSetBody({ id: 'w2-set' })
      await queue.enqueue('workout-1', w1)
      await queue.enqueue('workout-2', w2)

      await queue.flush()

      expect(send.mock.calls.map(([item]) => [item.workoutId, item.body])).toEqual([
        ['workout-1', w1],
        ['workout-2', w2],
      ])
    })
  })
})

describe.each([
  { status: 400, code: 'validation_failed' },
  { status: 409, code: 'workout_conflict' },
])('Given sets A and B in the queue and the API answering A with $status', ({ code }) => {
  describe('When flush runs', () => {
    it('Then A should be rejected, B should be sent and A should never be sent again', async () => {
      const a = pendingSetBody({ id: 'a' })
      const b = pendingSetBody({ id: 'b', setNumber: 2 })
      const send = vi.fn(
        async ({ id }: PendingItem): Promise<SendOutcome> =>
          id === 'a' ? { status: 'rejected', code, message: 'recusada' } : CONFIRMED,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, a)
      await queue.enqueue(WORKOUT_ID, b)

      await queue.flush()
      await queue.flush()

      const { pending, rejected } = queue.getSnapshot()
      expect({
        pending: pending.length,
        rejected: rejected.map((set) => set.code),
        sentIds: send.mock.calls.map(([item]) => item.id),
      }).toEqual({ pending: 0, rejected: [code], sentIds: ['a', 'b'] })
    })
  })
})

describe('Given a store whose reject write fails', () => {
  describe('When the API refuses the head set', () => {
    it('Then the refused set should stay in the rejected list and leave the pending one', async () => {
      const store: QueueStore = {
        ...createMemoryQueueStore(),
        reject: async () => {
          throw new Error('QuotaExceededError')
        },
      }
      const send = vi.fn(
        async (): Promise<SendOutcome> => ({
          status: 'rejected',
          code: 'planned_exercise_not_found',
          message: 'exercício removido',
        }),
      )
      const queue = createSyncQueue({ store, send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-1' }))

      await queue.flush()

      const { pending, rejected } = queue.getSnapshot()
      expect({ pending: pending.length, rejected: rejected.map(({ id }) => id) }).toEqual({
        pending: 0,
        rejected: ['set-1'],
      })
    })
  })
})

const FINISH_BODY: FinishWorkoutBody = {
  finishedAt: '2026-11-21T19:20:00.000Z',
  endReason: 'ended_early',
}

describe('Given two sets and the finish of the workout enqueued while send answers retry', () => {
  describe('When send starts answering confirmed and flush runs', () => {
    it('Then should send the items in order, sets first, and empty the queue', async () => {
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-1', setNumber: 1 }))
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-2', setNumber: 2 }))
      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)
      await queue.flush()
      send.mockClear()

      outcome = CONFIRMED
      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => [item.kind, item.id]),
        pending: queue.getSnapshot().pending,
      }).toEqual({
        sent: [
          ['set', 'set-1'],
          ['set', 'set-2'],
          ['finish', `${WORKOUT_ID}:finish`],
        ],
        pending: [],
      })
    })
  })
})

describe('Given the finish of a workout already in the queue', () => {
  describe('When enqueueFinish runs again for the same workout', () => {
    it('Then the queue should hold one finish', async () => {
      const queue = createSyncQueue({
        store: createMemoryQueueStore(),
        send: () => new Promise<SendOutcome>(() => {}),
        now: () => NOW_MS,
      })
      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)

      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)

      expect(queue.getSnapshot().pending.map(({ id }) => id)).toEqual([`${WORKOUT_ID}:finish`])
    })
  })
})

describe('Given a send that has not answered yet, for the finish', () => {
  describe('When the finish is enqueued', () => {
    it('Then the store should already hold the finish', async () => {
      const store = createMemoryQueueStore()
      const queue = createSyncQueue({
        store,
        send: () => new Promise<SendOutcome>(() => {}),
        now: () => NOW_MS,
      })

      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)

      expect((await store.load()).pending.map(({ kind, body }) => [kind, body])).toEqual([
        ['finish', FINISH_BODY],
      ])
    })
  })
})

describe('Given the finish of workout W1 followed by a set of workout W2 in the queue', () => {
  describe('When the API refuses the finish with 404', () => {
    it('Then the finish should leave the queue with no entry in rejected, and the set of W2 should still be sent', async () => {
      const send = vi.fn(
        async (item: PendingItem): Promise<SendOutcome> =>
          item.kind === 'finish'
            ? { status: 'rejected', code: 'workout_not_found', message: 'treino não encontrado' }
            : CONFIRMED,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueueFinish('workout-1', FINISH_BODY)
      await queue.enqueue('workout-2', pendingSetBody({ id: 'w2-set' }))

      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => item.id),
        snapshot: queue.getSnapshot(),
      }).toEqual({ sent: ['workout-1:finish', 'w2-set'], snapshot: { pending: [], rejected: [] } })
    })
  })
})

const SKIP_BODY: RecordWorkoutSkipBody = {
  plannedExerciseId: 'planned-prancha',
  skippedAt: '2026-11-21T18:40:00.000Z',
}

describe('Given two sets, a skip and the finish enqueued while send answers retry', () => {
  describe('When send starts answering confirmed and flush runs', () => {
    it('Then should send the items in order, sets, skip, finish, and empty the queue', async () => {
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-1', setNumber: 1 }))
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-2', setNumber: 2 }))
      await queue.enqueueSkip(WORKOUT_ID, SKIP_BODY)
      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)
      await queue.flush()
      send.mockClear()

      outcome = CONFIRMED
      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => [item.kind, item.id]),
        pending: queue.getSnapshot().pending,
      }).toEqual({
        sent: [
          ['set', 'set-1'],
          ['set', 'set-2'],
          ['skip', `${WORKOUT_ID}:skip:planned-prancha`],
          ['finish', `${WORKOUT_ID}:finish`],
        ],
        pending: [],
      })
    })
  })
})

describe('Given the skip of an exercise already in the queue', () => {
  describe('When enqueueSkip runs again for the same workout and exercise', () => {
    it('Then the queue should hold one skip, with an id apart from the finish', async () => {
      const queue = createSyncQueue({
        store: createMemoryQueueStore(),
        send: () => new Promise<SendOutcome>(() => {}),
        now: () => NOW_MS,
      })
      await queue.enqueueSkip(WORKOUT_ID, SKIP_BODY)
      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)

      await queue.enqueueSkip(WORKOUT_ID, SKIP_BODY)

      expect(queue.getSnapshot().pending.map(({ id }) => id)).toEqual([
        `${WORKOUT_ID}:skip:planned-prancha`,
        `${WORKOUT_ID}:finish`,
      ])
    })
  })
})

describe('Given a skip followed by the finish of the same workout in the queue', () => {
  describe('When the API refuses the skip with 404', () => {
    it('Then the skip should leave the queue with no entry in rejected, and the finish should still be sent', async () => {
      const send = vi.fn(
        async (item: PendingItem): Promise<SendOutcome> =>
          item.kind === 'skip'
            ? { status: 'rejected', code: 'workout_not_found', message: 'treino não encontrado' }
            : CONFIRMED,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueueSkip(WORKOUT_ID, SKIP_BODY)
      await queue.enqueueFinish(WORKOUT_ID, FINISH_BODY)

      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => item.kind),
        snapshot: queue.getSnapshot(),
      }).toEqual({ sent: ['skip', 'finish'], snapshot: { pending: [], rejected: [] } })
    })
  })
})

describe('Given set S enqueued while send answers retry', () => {
  describe('When the correction of S enters and send starts answering confirmed', () => {
    it('Then should send the set and then the correction, in this order, and empty the queue', async () => {
      const set = pendingSetBody({ id: 'set-s' })
      const correction = { loadG: 42500, reps: 10 }
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, set)
      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', correction)
      await queue.flush()
      send.mockClear()

      outcome = CONFIRMED
      await queue.flush()

      expect({
        calls: send.mock.calls.map(([item]) => [item.kind, item.body]),
        pending: queue.getSnapshot().pending,
      }).toEqual({
        calls: [
          ['set', set],
          ['correction', correction],
        ],
        pending: [],
      })
    })
  })
})

describe('Given set S and the correction of S to 42.500 g in the queue while send answers retry', () => {
  describe('When another correction of S to 40.000 g enters and send starts answering confirmed', () => {
    it('Then the queue should hold two items with the 40.000 g correction, and the API should receive only that correction', async () => {
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-s' }))
      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', { loadG: 42500, reps: 10 })
      await queue.flush()

      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', { loadG: 40000, reps: 10 })
      const queued = queue
        .getSnapshot()
        .pending.map(({ kind, body }) => [
          kind,
          body !== undefined && 'loadG' in body && body.loadG,
        ])
      await queue.flush()
      send.mockClear()
      outcome = CONFIRMED
      await queue.flush()

      expect({
        queued,
        sentCorrections: send.mock.calls
          .map(([item]) => item)
          .filter(({ kind }) => kind === 'correction')
          .map(({ body }) => body),
      }).toEqual({
        queued: [
          ['set', 42500],
          ['correction', 40000],
        ],
        sentCorrections: [{ loadG: 40000, reps: 10 }],
      })
    })
  })
})

describe('Given the correction of S to 42.500 g alone in the queue and a send that has not answered', () => {
  describe('When another correction of S to 40.000 g enters and the first send confirms', () => {
    it('Then the 40.000 g correction should stay and be sent in the same round, and the store should remove the id only after that second send', async () => {
      const store = createMemoryQueueStore()
      const events: string[] = []
      const remove = store.remove.bind(store)
      store.remove = async (id) => {
        events.push('remove')
        await remove(id)
      }
      let answerFirst: (outcome: SendOutcome) => void = () => {}
      const send = vi.fn((item: PendingItem) => {
        if (item.kind !== 'correction') return Promise.resolve(CONFIRMED)
        events.push(`send ${item.body.loadG}`)
        return item.body.loadG === 42500
          ? new Promise<SendOutcome>((resolve) => {
              answerFirst = resolve
            })
          : Promise.resolve(CONFIRMED)
      })
      const queue = createSyncQueue({ store, send, now: () => NOW_MS })
      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', { loadG: 42500, reps: 10 })
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))

      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', { loadG: 40000, reps: 10 })
      answerFirst(CONFIRMED)
      await queue.flush()

      expect({ events, pending: queue.getSnapshot().pending }).toEqual({
        events: ['send 42500', 'send 40000', 'remove'],
        pending: [],
      })
    })
  })
})

describe('Given the correction of set S followed by set T in the queue', () => {
  describe('When the API refuses the correction with 404', () => {
    it('Then the correction should leave the queue with no entry in rejected, and T should still be sent', async () => {
      const send = vi.fn(
        async (item: PendingItem): Promise<SendOutcome> =>
          item.kind === 'correction'
            ? { status: 'rejected', code: 'workout_set_not_found', message: 'série não encontrada' }
            : CONFIRMED,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueueCorrection(WORKOUT_ID, 'set-s', { loadG: 42500, reps: 10 })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-t', setNumber: 2 }))

      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => item.id),
        snapshot: queue.getSnapshot(),
      }).toEqual({
        sent: [`${WORKOUT_ID}:correction:set-s`, 'set-t'],
        snapshot: { pending: [], rejected: [] },
      })
    })
  })
})

describe('Given a set, a correction and the finish of workout W and a set of workout V in the queue while send answers retry', () => {
  describe('When W is discarded and send starts answering confirmed', () => {
    it('Then should send the set of V and then the discard of W, and nothing else of W', async () => {
      const otherWorkoutId = '0193a1b2-0000-7000-8000-000000000602'
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const store = createMemoryQueueStore()
      const queue = createSyncQueue({ store, send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-1' }))
      await queue.enqueue(otherWorkoutId, pendingSetBody({ id: 'set-v' }))
      await queue.enqueueCorrection(WORKOUT_ID, 'set-1', { loadG: 42500, reps: 10 })
      await queue.enqueueFinish(WORKOUT_ID, {
        finishedAt: '2026-11-21T19:20:00.000Z',
        endReason: 'ended_early',
      })

      await queue.discardWorkout(WORKOUT_ID)
      await queue.flush()
      const stored = (await store.load()).pending.map(({ id }) => id)
      send.mockClear()
      outcome = CONFIRMED
      await queue.flush()

      expect({
        stored,
        sent: send.mock.calls.map(([item]) => item.id),
        pending: queue.getSnapshot().pending,
      }).toEqual({
        stored: ['set-v', `${WORKOUT_ID}:discard`],
        sent: ['set-v', `${WORKOUT_ID}:discard`],
        pending: [],
      })
    })
  })
})

describe('Given set S of workout W in flight, with the send not answered yet', () => {
  describe('When W is discarded and the send of S then confirms', () => {
    it('Then the discard of W should be sent after S, and S should not be sent again', async () => {
      let answerS: (outcome: SendOutcome) => void = () => {}
      const send = vi.fn((item: PendingItem) =>
        item.id === 'set-s'
          ? new Promise<SendOutcome>((resolve) => {
              answerS = resolve
            })
          : Promise.resolve(CONFIRMED),
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueue(WORKOUT_ID, pendingSetBody({ id: 'set-s' }))
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1))

      await queue.discardWorkout(WORKOUT_ID)
      answerS(CONFIRMED)
      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => item.id),
        pending: queue.getSnapshot().pending,
      }).toEqual({ sent: ['set-s', `${WORKOUT_ID}:discard`], pending: [] })
    })
  })
})

describe('Given the discard of workout W followed by a set of workout V in the queue', () => {
  describe('When the API refuses the discard with 409 and answers the set with retry', () => {
    it('Then the discard should leave the queue with no entry in rejected, and the set of V should stay', async () => {
      const send = vi.fn(
        async (item: PendingItem): Promise<SendOutcome> =>
          item.kind === 'discard'
            ? { status: 'rejected', code: 'conflict', message: 'conflito' }
            : RETRY,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.discardWorkout(WORKOUT_ID)
      await queue.enqueue('0193a1b2-0000-7000-8000-000000000602', pendingSetBody({ id: 'set-v' }))

      await queue.flush()

      const { pending, rejected } = queue.getSnapshot()
      expect({ pending: pending.map(({ id }) => id), rejected }).toEqual({
        pending: ['set-v'],
        rejected: [],
      })
    })
  })
})

describe('Given a warm-up set, a work set and the finish enqueued while send answers retry (ADR-044)', () => {
  describe('When send starts answering confirmed and flush runs', () => {
    it('Then should send the warm-up set first, then the work set, then the finish', async () => {
      let outcome: SendOutcome = RETRY
      const send = vi.fn(async (_item: PendingItem) => outcome)
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody())
      await queue.enqueue(WORKOUT_ID, pendingSetBody())
      await queue.enqueueFinish(WORKOUT_ID, {
        finishedAt: '2026-11-21T19:00:00.000Z',
        endReason: 'completed',
      })
      await queue.flush()
      send.mockClear()

      outcome = CONFIRMED
      await queue.flush()

      expect(send.mock.calls.map(([item]) => item.kind)).toEqual(['warmup', 'set', 'finish'])
    })
  })
})

describe('Given the same warm-up set enqueued twice', () => {
  describe('When the queue is read', () => {
    it('Then should hold it once', async () => {
      const queue = createSyncQueue({
        store: createMemoryQueueStore(),
        send: () => new Promise<SendOutcome>(() => {}),
        now: () => NOW_MS,
      })
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody())
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody())

      expect(queue.getSnapshot().pending.map(({ kind }) => kind)).toEqual(['warmup'])
    })
  })
})

describe('Given a warm-up set followed by a work set in the queue', () => {
  describe('When the API refuses the warm-up set with 409 warmup_after_work_set', () => {
    it('Then the warm-up set leaves in silence and the work set still goes (D-97-01)', async () => {
      const send = vi.fn(
        async (item: PendingItem): Promise<SendOutcome> =>
          item.kind === 'warmup'
            ? { status: 'rejected', code: 'warmup_after_work_set', message: 'Dado inválido' }
            : CONFIRMED,
      )
      const queue = createSyncQueue({ store: createMemoryQueueStore(), send, now: () => NOW_MS })
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody())
      await queue.enqueue(WORKOUT_ID, pendingSetBody())
      await queue.flush()

      expect({
        sent: send.mock.calls.map(([item]) => item.kind),
        ...queue.getSnapshot(),
      }).toEqual({ sent: ['warmup', 'set'], pending: [], rejected: [] })
    })
  })
})

describe('Given only warm-up sets of workout W in the queue while send answers retry', () => {
  describe('When W is discarded', () => {
    it('Then the warm-up sets leave and only the removal of W stays', async () => {
      const queue = createSyncQueue({
        store: createMemoryQueueStore(),
        send: async () => RETRY,
        now: () => NOW_MS,
      })
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody())
      await queue.enqueueWarmup(WORKOUT_ID, pendingWarmupBody({ id: 'warmup-2', warmupNumber: 2 }))

      await queue.discardWorkout(WORKOUT_ID)

      expect(queue.getSnapshot().pending.map(({ kind }) => kind)).toEqual(['discard'])
    })
  })
})
