'use client'

import { usePathname } from 'next/navigation'
import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { clearCopies } from '@/sync/copies'
import { hasCachedToday } from '@/sync/today-cache'
import { fetchSession } from './auth-client'
import { goHome, OfflineNotice } from './offline-notice'
import { SignInScreen } from './sign-in-screen'

// The enrollment link and the offline fallback must open before any passkey exists; the link to
// turn the emails off opens without signing in, see ADR-037.
const OPEN_PATHS: ReadonlySet<string> = new Set(['/cadastro', '/~offline', '/desligar-emails'])

export type AuthGateProps = {
  children: ReactNode
}

// The pages that read only the copies on the device, so they open without signal (ADR-021).
const OFFLINE_PATHS: ReadonlySet<string> = new Set(['/', '/mapa', '/periodo', '/historico'])

type GateState =
  | { status: 'pending' }
  // Verified by a 200; otherwise the copy of the workout of the day stood in for it without signal.
  | { status: 'authenticated'; verified: boolean }
  | { status: 'unauthenticated' }
  | { status: 'offline' }

// Without signal the copy of the workout of the day, which only exists after a 200 with a session,
// opens the pages that read the copies (FR-013); a 401 deletes the copies (issue #90).
async function checkSession(): Promise<GateState> {
  const state = await fetchSession()
  if (state === 'authenticated') return { status: 'authenticated', verified: true }
  if (state === 'unauthenticated') {
    await clearCopies()
    return { status: 'unauthenticated' }
  }
  return (await hasCachedToday())
    ? { status: 'authenticated', verified: false }
    : { status: 'offline' }
}

// The session is checked on opening and on coming back to the foreground, never on a change of
// page, so a tap never waits for it (issue #90).
export function AuthGate({ children }: AuthGateProps) {
  const pathname = usePathname()
  const isOpenPath = OPEN_PATHS.has(pathname)
  const [session, setSession] = useState<GateState>({ status: 'pending' })

  const needsCheck = !isOpenPath && session.status === 'pending'
  useEffect(() => {
    if (needsCheck) checkSession().then(setSession)
  }, [needsCheck])

  // Back in the foreground the screen stays while the check runs; only a 401 replaces it.
  const recheckInBackground = useCallback(() => {
    checkSession().then((checked) =>
      setSession((current) =>
        checked.status === 'unauthenticated' ||
        (checked.status === 'authenticated' && checked.verified)
          ? checked
          : current,
      ),
    )
  }, [])

  useEffect(() => {
    if (session.status !== 'authenticated') return
    const onVisible = () => {
      if (document.visibilityState === 'visible') recheckInBackground()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [session.status, recheckInBackground])

  const retry = () => setSession({ status: 'pending' })

  if (isOpenPath) return children
  if (session.status === 'authenticated') {
    if (session.verified || OFFLINE_PATHS.has(pathname)) return children
    return <OfflineNotice onRetry={retry} onHome={goHome} />
  }
  if (session.status === 'unauthenticated') {
    return (
      <SignInScreen onSignedIn={() => setSession({ status: 'authenticated', verified: true })} />
    )
  }
  if (session.status === 'offline') {
    return <OfflineNotice onRetry={retry} onHome={pathname === '/' ? undefined : goHome} />
  }
  return <main aria-busy="true" className="flex-1" />
}
