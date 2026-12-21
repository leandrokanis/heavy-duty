import { useCallback, useEffect, useState } from 'react'
import type { FetchResult, Resource } from './resource-cache'

export type CachedState<T> =
  | { status: 'loading' }
  | { status: 'ok'; data: T }
  | { status: 'offline' }
  | { status: 'unauthenticated' }

export type CachedResource<T> = {
  state: CachedState<T>
  // Asks the API again even with a fresh copy, as after "Tentar de novo" or the sign-in.
  reload: () => void
}

function initialStateOf<T>(resource: Resource<T>): CachedState<T> {
  const copy = resource.peek()
  return copy === null ? { status: 'loading' } : { status: 'ok', data: copy }
}

function sameData<T>(state: CachedState<T>, data: T): boolean {
  return state.status === 'ok' && JSON.stringify(state.data) === JSON.stringify(data)
}

// An answer equal to the shown data keeps the state, so the screen does not render again; a
// failure keeps the data on screen and only shows offline without any.
function nextState<T>(current: CachedState<T>, answer: FetchResult<T>): CachedState<T> {
  if (answer.status === 'ok') {
    return sameData(current, answer.data) ? current : { status: 'ok', data: answer.data }
  }
  if (answer.status === 'unauthenticated') return answer
  return current.status === 'ok' ? current : answer
}

// The copy on the device shows at once and the answer of the API replaces it when it comes; the
// loading state only exists while there is no copy (issue #90).
export function useCachedResource<T>(resource: Resource<T>): CachedResource<T> {
  const [state, setState] = useState<CachedState<T>>(() => initialStateOf(resource))

  useEffect(() => {
    let active = true
    const apply = (answer: FetchResult<T>) => {
      if (active) setState((current) => nextState(current, answer))
    }
    const unsubscribe = resource.subscribe(apply)
    resource.read().then((copy) => {
      if (!active) return
      if (copy !== null) {
        setState((current) =>
          current.status === 'loading' ? { status: 'ok', data: copy } : current,
        )
      }
      resource.refresh().then(apply)
    })
    const onVisible = () => {
      if (document.visibilityState === 'visible') resource.refresh().then(apply)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      unsubscribe()
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [resource])

  const reload = useCallback(() => {
    setState((current) => (current.status === 'ok' ? current : { status: 'loading' }))
    resource
      .refresh({ force: true })
      .then((answer) => setState((current) => nextState(current, answer)))
  }, [resource])

  return { state, reload }
}

export function dataOf<T>(state: CachedState<T>): T | null {
  return state.status === 'ok' ? state.data : null
}
