import { db, uid } from './db'
import { ROOT, type LinkItem } from './schema'

/** Add a scheme if missing and make sure the result parses as a URL. */
export function normalizeUrl(raw: string): string | null {
  const value = raw.trim()
  if (!value) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : `https://${value}`
  try {
    const u = new URL(withScheme)
    if (!/^https?:$/.test(u.protocol)) return null
    return u.toString()
  } catch {
    return null
  }
}

async function nextOrder(parentId: string) {
  const siblings = await db.links.where('parentId').equals(parentId).toArray()
  return siblings.length ? Math.max(...siblings.map((s) => s.order)) + 1 : 0
}

export async function addLink(input: { title: string; url: string; parentId?: string }) {
  const url = normalizeUrl(input.url)
  if (!url) throw new Error('Invalid URL')
  const parentId = input.parentId ?? ROOT
  const item: LinkItem = {
    id: uid(),
    parentId,
    kind: 'link',
    title: input.title.trim() || new URL(url).hostname.replace(/^www\./, ''),
    url,
    order: await nextOrder(parentId),
    createdAt: Date.now(),
  }
  await db.links.add(item)
  return item
}

export async function addFolder(input: { title: string; parentId?: string }) {
  const parentId = input.parentId ?? ROOT
  const item: LinkItem = {
    id: uid(),
    parentId,
    kind: 'folder',
    title: input.title.trim() || 'New folder',
    order: await nextOrder(parentId),
    createdAt: Date.now(),
  }
  await db.links.add(item)
  return item
}

export async function updateLink(id: string, patch: { title?: string; url?: string }) {
  const next: Partial<LinkItem> = {}
  if (patch.title !== undefined) next.title = patch.title.trim()
  if (patch.url !== undefined) {
    const url = normalizeUrl(patch.url)
    if (!url) throw new Error('Invalid URL')
    next.url = url
  }
  await db.links.update(id, next)
}

export async function removeLink(id: string) {
  await db.transaction('rw', db.links, async () => {
    const stack = [id]
    const doomed: string[] = []
    while (stack.length) {
      const current = stack.pop()!
      doomed.push(current)
      const children = await db.links.where('parentId').equals(current).primaryKeys()
      stack.push(...children)
    }
    await db.links.bulkDelete(doomed)
  })
}

/** Move `id` into `parentId`, placing it before `beforeId` (or last). */
export async function moveLink(id: string, parentId: string, beforeId?: string | null) {
  await db.transaction('rw', db.links, async () => {
    const item = await db.links.get(id)
    if (!item) return
    // Guard against moving a folder into itself / its descendants.
    let cursor: string = parentId
    while (cursor !== ROOT) {
      if (cursor === id) return
      cursor = (await db.links.get(cursor))?.parentId ?? ROOT
    }
    const siblings = (await db.links.where('parentId').equals(parentId).toArray())
      .filter((s) => s.id !== id)
      .sort((a, b) => a.order - b.order)
    const index = beforeId ? siblings.findIndex((s) => s.id === beforeId) : -1
    siblings.splice(index === -1 ? siblings.length : index, 0, { ...item, parentId })
    await db.links.bulkPut(siblings.map((s, i) => ({ ...s, order: i })))
  })
}

/** Import a tree (e.g. from chrome.bookmarks) in one transaction. */
export interface ImportNode {
  title: string
  url?: string
  children?: ImportNode[]
}

export async function importTree(nodes: ImportNode[], parentId: string = ROOT) {
  let count = 0
  await db.transaction('rw', db.links, async () => {
    const walk = async (list: ImportNode[], parent: string) => {
      for (const node of list) {
        if (node.children) {
          if (!node.children.length) continue
          const folder = await addFolder({ title: node.title, parentId: parent })
          await walk(node.children, folder.id)
        } else if (node.url) {
          const url = normalizeUrl(node.url)
          if (!url) continue
          await addLink({ title: node.title, url, parentId: parent })
          count++
        }
      }
    }
    await walk(nodes, parentId)
  })
  return count
}

/** All http(s) link URLs under a folder (depth-first, in display order). */
export async function urlsIn(id: string): Promise<string[]> {
  const item = await db.links.get(id)
  if (!item) return []
  if (item.kind === 'link') return item.url ? [item.url] : []
  const children = (await db.links.where('parentId').equals(id).toArray()).sort(
    (a, b) => a.order - b.order,
  )
  const out: string[] = []
  for (const child of children) out.push(...(await urlsIn(child.id)))
  return out
}
