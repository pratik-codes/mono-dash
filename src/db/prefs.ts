import { db } from './db'
import { DEFAULT_PREFS, type Prefs } from './schema'

export async function loadPrefs(): Promise<Prefs> {
  const rows = await db.prefs.toArray()
  return rows.reduce<Prefs>(
    (acc, r) => (r.key in DEFAULT_PREFS ? { ...acc, [r.key]: r.value } : acc),
    { ...DEFAULT_PREFS },
  )
}

export async function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  await db.prefs.put({ key, value })
}
