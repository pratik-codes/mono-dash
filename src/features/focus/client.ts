import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db, kvGet, kvSet } from '@/db/db'
import {
  DEFAULT_FOCUS_CONFIG,
  KV_CONFIG,
  KV_SESSION,
  type FocusConfig,
  type FocusKind,
  type FocusMessage,
  type FocusSession,
} from './core'

const send = (m: FocusMessage) => chrome.runtime.sendMessage(m).catch(() => undefined)

export const startFocus = (kind: FocusKind, minutes?: number) => send({ type: 'focus:start', kind, minutes })
export const stopFocus = () => send({ type: 'focus:stop' })
export const syncFocus = () => send({ type: 'focus:sync' })

export async function saveFocusConfig(config: FocusConfig) {
  await kvSet(KV_CONFIG, config)
  await syncFocus() // re-applies blocking rules if a session is running
}

export function useFocus() {
  const config = useLiveQuery(async () => ({ ...DEFAULT_FOCUS_CONFIG, ...(await kvGet<FocusConfig>(KV_CONFIG)) }), [])
  const session = useLiveQuery(async () => (await kvGet<FocusSession>(KV_SESSION)) ?? null, [])
  return {
    config: config ?? DEFAULT_FOCUS_CONFIG,
    session: session ?? null,
    ready: config !== undefined && session !== undefined,
  }
}

/** Seconds left in the session; ticks every second and nudges the worker when it hits zero. */
export function useRemaining(session: FocusSession | null) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!session) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [session])
  const left = session ? Math.max(0, session.endsAt - now) : 0
  useEffect(() => {
    if (session && left === 0) {
      const t = setTimeout(syncFocus, 400)
      return () => clearTimeout(t)
    }
  }, [session, left])
  return left
}

export const formatClock = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export { db }
