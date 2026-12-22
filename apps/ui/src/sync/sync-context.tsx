'use client'

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { deleteWorkout } from '@/features/workout/workout-discard-client'
import { postWorkoutFinish } from '@/features/workout/workout-finish-client'
import { postWorkoutSet } from '@/features/workout/workout-set-client'
import { patchWorkoutSet } from '@/features/workout/workout-set-correction-client'
import { postWorkoutSkip } from '@/features/workout/workout-skip-client'
import { postWorkoutWarmupSet } from '@/features/workout/workout-warmup-client'
import { invalidateCopies } from './copies'
import { openLocalDb } from './local-db'
import { createDexieQueueStore, createMemoryQueueStore } from './queue-store'
import type { PendingItem, QueueContents, QueueStore } from './sync.types'
import { createSyncQueue, type SyncQueue } from './sync-queue'
import { useSyncTriggers } from './use-sync-triggers'

const SyncQueueContext = createContext<SyncQueue | null>(null)

// Opens the database on the first use and falls back to memory when IndexedDB is unavailable (FR-016).
function createDeferredStore(): QueueStore {
  const opened: Promise<QueueStore> = openLocalDb().then((db) =>
    db ? createDexieQueueStore(db) : createMemoryQueueStore(),
  )
  return {
    load: async () => (await opened).load(),
    add: async (set) => (await opened).add(set),
    replace: async (item) => (await opened).replace(item),
    remove: async (id) => (await opened).remove(id),
    discardWorkout: async (item) => (await opened).discardWorkout(item),
    reject: async (id, reason) => (await opened).reject(id, reason),
    clearRejected: async () => (await opened).clearRejected(),
  }
}

// The queue holds sets, warm-up sets, their corrections, the exercises left out, the end and the discard of the workout; each kind has its own route.
export function sendPendingItem(item: PendingItem) {
  switch (item.kind) {
    case 'set':
      return postWorkoutSet(item.workoutId, item.body)
    case 'warmup':
      return postWorkoutWarmupSet(item.workoutId, item.body)
    case 'skip':
      return postWorkoutSkip(item.workoutId, item.body)
    case 'correction':
      return patchWorkoutSet(item.workoutId, item.setId, item.body)
    case 'finish':
      return postWorkoutFinish(item.workoutId, item.body)
    case 'discard':
      return deleteWorkout(item.workoutId)
  }
}

let appQueue: SyncQueue | null = null

// One queue per page, so a remount or a StrictMode double render never sends from two queues.
function getAppQueue(): SyncQueue {
  appQueue ??= createSyncQueue({
    store: typeof indexedDB === 'undefined' ? createMemoryQueueStore() : createDeferredStore(),
    send: sendPendingItem,
  })
  return appQueue
}

export type SyncProviderProps = {
  // A ready queue, so a test drives the provider without IndexedDB or the network.
  queue?: SyncQueue
  children: ReactNode
}

export function SyncProvider({ queue: injected, children }: SyncProviderProps) {
  const [queue] = useState(() => injected ?? getAppQueue())
  const { pending } = useQueueSnapshot(queue)
  useSyncTriggers(queue, pending.length > 0)
  useInvalidateWhenSent(pending.length)
  useEffect(() => {
    void navigator.storage?.persist?.()
  }, [])
  return <SyncQueueContext value={queue}>{children}</SyncQueueContext>
}

// The copies asked before the queue sent the items of a workout miss them: they go stale once it
// is empty, and the screens on view ask again (ADR-021).
function useInvalidateWhenSent(pendingCount: number): void {
  const hadPending = useRef(false)
  useEffect(() => {
    if (pendingCount > 0) hadPending.current = true
    else if (hadPending.current) {
      hadPending.current = false
      invalidateCopies()
    }
  }, [pendingCount])
}

export function useSyncQueue(): SyncQueue {
  const queue = useContext(SyncQueueContext)
  if (!queue) throw new Error('useSyncQueue needs a SyncProvider')
  return queue
}

function useQueueSnapshot(queue: SyncQueue): QueueContents {
  return useSyncExternalStore(queue.subscribe, queue.getSnapshot, queue.getSnapshot)
}

export function useSyncSnapshot(): QueueContents {
  return useQueueSnapshot(useSyncQueue())
}
