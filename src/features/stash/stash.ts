import { db, uid } from '@/db/db'
import type { Stash, StashTab } from '@/db/schema'

/** Pages that carry no context worth saving (new tabs, blanks, this extension's own pages). */
function isStashable(url: string) {
  if (!url) return false
  if (url === 'about:blank' || url.startsWith('chrome://newtab') || url.startsWith('chrome-search://')) return false
  return !url.startsWith(chrome.runtime.getURL('/'))
}

/**
 * Save every tab in the current window as a stash, then close them.
 * The tab you are looking at (this new-tab page) is kept so the window never closes.
 * Returns the saved stash, or null when there was nothing to save.
 */
export async function stashTabs(): Promise<Stash | null> {
  const [current] = await chrome.tabs.query({ active: true, currentWindow: true })
  const tabs = await chrome.tabs.query({ currentWindow: true })

  const saved: StashTab[] = []
  for (const t of tabs) {
    const url = t.url || t.pendingUrl || ''
    if (t.id === current?.id || !isStashable(url)) continue
    saved.push({ url, title: t.title?.trim() || url, pinned: !!t.pinned })
  }
  if (!saved.length) return null

  const stash: Stash = { id: uid(), createdAt: Date.now(), tabs: saved }
  // Persist first: tabs are only closed once the stash is safely in IndexedDB.
  await db.stashes.put(stash)

  const toClose = tabs.filter((t) => t.id !== undefined && t.id !== current?.id).map((t) => t.id!)
  await chrome.tabs.remove(toClose).catch(() => undefined)
  return stash
}

/** Reopen a stash in the current window. The stash itself is kept until deleted. */
export async function restoreStash(stash: Stash) {
  for (const [i, t] of stash.tabs.entries()) {
    await chrome.tabs.create({ url: t.url, pinned: t.pinned, active: i === 0 }).catch(() => undefined)
  }
}

export const deleteStash = (id: string) => db.stashes.delete(id)
