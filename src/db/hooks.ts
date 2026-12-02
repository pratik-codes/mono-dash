import { useLiveQuery } from 'dexie-react-hooks'
import { useCallback } from 'react'
import { db } from './db'
import { setPref } from './prefs'
import { DEFAULT_PREFS, type Prefs } from './schema'

/** Reactive preferences. `ready` is false until IndexedDB has answered. */
export function usePrefs() {
  const rows = useLiveQuery(() => db.prefs.toArray(), [])
  const prefs = { ...DEFAULT_PREFS } as Prefs
  for (const r of rows ?? []) {
    if (r.key in DEFAULT_PREFS) (prefs as unknown as Record<string, unknown>)[r.key] = r.value
  }
  const set = useCallback(<K extends keyof Prefs>(key: K, value: Prefs[K]) => setPref(key, value), [])
  return { prefs, set, ready: rows !== undefined }
}
