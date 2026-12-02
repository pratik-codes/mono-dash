import Dexie, { type EntityTable, type Table } from 'dexie'
import type {
  BackgroundItem,
  DayStat,
  KvRow,
  LinkItem,
  PrefRow,
  QuoteItem,
  Stash,
} from './schema'

/**
 * Single source of truth for every piece of user data.
 * Used from both the new-tab page and the background service worker.
 */
export const db = new Dexie('mono-dash') as Dexie & {
  links: EntityTable<LinkItem, 'id'>
  prefs: EntityTable<PrefRow, 'key'>
  backgrounds: EntityTable<BackgroundItem, 'id'>
  quotes: EntityTable<QuoteItem, 'id'>
  analytics: Table<DayStat, [string, string]>
  kv: EntityTable<KvRow, 'key'>
  stashes: EntityTable<Stash, 'id'>
}

db.version(1).stores({
  links: 'id, parentId, order',
  prefs: 'key',
  backgrounds: 'id, kind, favorite, createdAt',
  quotes: 'id, source, favorite, createdAt',
  analytics: '[domain+day], day, domain',
  kv: 'key',
})

db.version(2).stores({
  stashes: 'id, createdAt',
})

export const uid = () => crypto.randomUUID()

export async function kvGet<T>(key: string): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined
}

export async function kvSet(key: string, value: unknown) {
  await db.kv.put({ key, value })
}

export async function kvDel(key: string) {
  await db.kv.delete(key)
}
