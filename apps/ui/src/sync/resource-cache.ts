import { SEND_TIMEOUT_MS } from '@/features/workout/workout.config'
import { getLocalDb, type LocalDb } from './local-db'
import type { ProgramCacheRow } from './sync.types'

export type FetchResult<T> =
  | { status: 'ok'; data: T }
  | { status: 'unauthenticated' }
  | { status: 'offline' }

type RowKey = ProgramCacheRow['key']

// Decided by the PO in issue #90: a quick change of screens does not ask again for what just came.
export const FRESH_MS = 30_000

// What a listening screen receives when an answer of the API changes the copy.
export type ResourceEvent<T> = { status: 'ok'; data: T } | { status: 'unauthenticated' }

export type ResourceOptions<T> = {
  key: RowKey
  fetch: () => Promise<FetchResult<T>>
  toRow: (data: T, savedAtMs: number) => ProgramCacheRow
  fromRow: (row: ProgramCacheRow) => T | undefined
  now?: () => number
  // How long a request may wait for the API before it counts as offline.
  timeoutMs?: number
}

export type Resource<T> = {
  // The copy in memory, read synchronously so a screen seen before shows on its first render.
  peek(): T | null
  // The copy on the device: memory first, then IndexedDB.
  read(): Promise<T | null>
  // Asks the API unless the copy in memory came from it less than FRESH_MS ago or a request for
  // it is already in flight; force asks anyway.
  refresh(options?: { force?: boolean }): Promise<FetchResult<T>>
  // The copy may be old, as after the queue sent sets: listening screens get it again now.
  invalidate(): void
  subscribe(listener: (event: ResourceEvent<T>) => void): () => void
  clear(): Promise<void>
}

type Registered = { dropCopy(): Promise<void>; tellSignedOut(): void }

// Every resource of the page, so a 401 on any of them deletes all the copies (FR-007).
const registry = new Set<Registered>()

async function signedOut(): Promise<void> {
  await Promise.all([...registry].map((resource) => resource.dropCopy()))
  for (const resource of registry) resource.tellSignedOut()
}

// A timer of the page, so the tests drive it; the late answer of the API is dropped.
function withTimeout<T>(answer: Promise<FetchResult<T>>, timeoutMs: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const late = new Promise<FetchResult<T>>((resolve) => {
    timer = setTimeout(() => resolve({ status: 'offline' }), timeoutMs)
  })
  return Promise.race([answer, late]).finally(() => clearTimeout(timer))
}

async function withDb<R>(use: (db: LocalDb) => Promise<R>): Promise<R | undefined> {
  try {
    const db = await getLocalDb()
    return db ? await use(db) : undefined
  } catch {
    return undefined
  }
}

export function createResource<T>({
  key,
  fetch,
  toRow,
  fromRow,
  now = Date.now,
  timeoutMs = SEND_TIMEOUT_MS,
}: ResourceOptions<T>): Resource<T> {
  let memory: T | null = null
  let inFlight: Promise<FetchResult<T>> | null = null
  // Only an answer of the API in this page counts: a copy read from IndexedDB is always refreshed.
  let fetchedAtMs: number | null = null
  const listeners = new Set<(event: ResourceEvent<T>) => void>()

  function notify(event: ResourceEvent<T>): void {
    for (const listener of listeners) listener(event)
  }

  async function request(): Promise<FetchResult<T>> {
    const result = await withTimeout(fetch(), timeoutMs)
    if (result.status === 'ok') {
      fetchedAtMs = now()
      await store(result.data)
      notify(result)
    }
    if (result.status === 'unauthenticated') await signedOut()
    return result
  }

  async function store(data: T): Promise<void> {
    memory = data
    await withDb((db) => db.programCache.put(toRow(data, now())))
  }

  function refresh({ force = false } = {}): Promise<FetchResult<T>> {
    const fresh = fetchedAtMs !== null && now() - fetchedAtMs < FRESH_MS
    if (!force && fresh && memory !== null && inFlight === null) {
      return Promise.resolve({ status: 'ok', data: memory })
    }
    inFlight ??= request().finally(() => {
      inFlight = null
    })
    return inFlight
  }

  async function clear(): Promise<void> {
    memory = null
    fetchedAtMs = null
    await withDb((db) => db.programCache.delete(key))
  }

  registry.add({ dropCopy: clear, tellSignedOut: () => notify({ status: 'unauthenticated' }) })

  return {
    peek: () => memory,
    refresh,
    clear,
    invalidate() {
      fetchedAtMs = null
      if (listeners.size > 0) void refresh()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async read() {
      if (memory !== null) return memory
      const row = await withDb((db) => db.programCache.get(key))
      const copy = row ? fromRow(row) : undefined
      if (copy !== undefined && memory === null) memory = copy
      return memory
    },
  }
}
