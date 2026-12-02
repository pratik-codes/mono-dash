import type { LinkItem } from '@/db/schema'

export function groupByParent(items: LinkItem[]) {
  const map = new Map<string, LinkItem[]>()
  for (const item of items) {
    const list = map.get(item.parentId) ?? []
    list.push(item)
    map.set(item.parentId, list)
  }
  for (const list of map.values()) list.sort((a, b) => a.order - b.order)
  return map
}

/** Folder choices for a <select>, depth-first. `exclude` hides a folder and its descendants. */
export function folderOptions(items: LinkItem[], exclude?: string) {
  const byParent = groupByParent(items)
  const out: Array<{ id: string; title: string; depth: number }> = []
  const walk = (parent: string, depth: number) => {
    for (const item of byParent.get(parent) ?? []) {
      if (item.kind !== 'folder' || item.id === exclude) continue
      out.push({ id: item.id, title: item.title, depth })
      walk(item.id, depth + 1)
    }
  }
  walk('root', 0)
  return out
}

export function folderPath(items: LinkItem[], id: string) {
  const byId = new Map(items.map((i) => [i.id, i]))
  const parts: string[] = []
  let cursor = byId.get(id)?.parentId
  while (cursor && cursor !== 'root') {
    const folder = byId.get(cursor)
    if (!folder) break
    parts.unshift(folder.title)
    cursor = folder.parentId
  }
  return parts
}

export function countLinks(byParent: Map<string, LinkItem[]>, id: string): number {
  return (byParent.get(id) ?? []).reduce(
    (n, c) => n + (c.kind === 'folder' ? countLinks(byParent, c.id) : 1),
    0,
  )
}
