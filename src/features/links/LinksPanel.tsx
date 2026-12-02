import * as ContextMenu from '@radix-ui/react-context-menu'
import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import {
  BookmarkPlus,
  ChevronRight,
  ExternalLink,
  Folder,
  FolderPlus,
  Link2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useRef, useState, type DragEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Panel } from '@/components/ui/Panel'
import { toast } from '@/components/ui/Toast'
import { db } from '@/db/db'
import { moveLink, removeLink, urlsIn } from '@/db/links'
import { ROOT, type LinkItem } from '@/db/schema'
import { usePrefs } from '@/db/hooks'
import { cn } from '@/lib/cn'
import { faviconUrl, hostname } from '@/lib/favicon'
import { importChromeBookmarks } from './bookmarks'
import { LinkEditor, type EditorTarget } from './LinkEditor'
import { openAll, openUrl } from './open'
import { countLinks, folderPath, groupByParent } from './tree'

type DropPos = 'before' | 'after' | 'into'

interface Ctx {
  byParent: Map<string, LinkItem[]>
  expanded: Set<string>
  toggle: (id: string) => void
  expand: (id: string) => void
  edit: (item: LinkItem) => void
  open: (item: LinkItem, e: { metaKey?: boolean; ctrlKey?: boolean }) => void
  remove: (item: LinkItem) => void
  newIn: (mode: 'new-link' | 'new-folder', parentId: string) => void
  dragId: string | null
  setDragId: (id: string | null) => void
  drop: { id: string; pos: DropPos } | null
  setDrop: (d: { id: string; pos: DropPos } | null) => void
}

export function LinksPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const items = useLiveQuery(() => db.links.toArray(), [])
  const { prefs } = usePrefs()
  const [query, setQuery] = useState('')
  const [editor, setEditor] = useState<EditorTarget | null>(null)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const [dragId, setDragId] = useState<string | null>(null)
  const [drop, setDrop] = useState<Ctx['drop']>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const all = items ?? []
  const byParent = useMemo(() => groupByParent(all), [all])
  const q = query.trim().toLowerCase()
  const matches = q
    ? all.filter(
        (i) =>
          i.kind === 'link' && (i.title.toLowerCase().includes(q) || hostname(i.url ?? '').toLowerCase().includes(q)),
      )
    : []

  const close = (o: boolean) => {
    onOpenChange(o)
    if (!o) setTimeout(() => (setQuery(''), setEditor(null)), 200)
  }

  const ctx: Ctx = {
    byParent,
    expanded,
    toggle: (id) =>
      setExpanded((s) => {
        const n = new Set(s)
        n.has(id) ? n.delete(id) : n.add(id)
        return n
      }),
    expand: (id) => setExpanded((s) => new Set(s).add(id)),
    edit: (item) => setEditor({ mode: 'edit', item }),
    open: async (item, e) => {
      const newTab = prefs.openLinksInNewTab || !!e.metaKey || !!e.ctrlKey
      if (item.kind === 'link' && item.url) return openUrl(item.url, newTab)
      const urls = await urlsIn(item.id)
      if (urls.length) openAll(urls)
      else toast('This folder has no links yet')
    },
    remove: async (item) => {
      // Snapshot the subtree so the delete can be undone.
      const doomed: LinkItem[] = []
      const walk = (i: LinkItem) => (doomed.push(i), (byParent.get(i.id) ?? []).forEach(walk))
      walk(item)
      await removeLink(item.id)
      toast(`Deleted “${item.title}”`, { label: 'Undo', onClick: () => db.links.bulkPut(doomed) })
    },
    newIn: (mode, parentId) => setEditor({ mode, parentId }),
    dragId,
    setDragId,
    drop,
    setDrop,
  }

  async function onImport() {
    try {
      const n = await importChromeBookmarks()
      toast(n ? `Imported ${n} bookmarks` : 'No bookmarks found')
    } catch {
      toast('Couldn’t read Chrome bookmarks')
    }
  }

  return (
    <Panel
      open={open}
      onOpenChange={close}
      title="Links"
      placement="bottom-left"
      scrim={false}
      className="flex max-h-[min(40rem,74vh)] w-[25.25rem] flex-col overflow-hidden"
      onOpenAutoFocus={(e) => {
        e.preventDefault()
        searchRef.current?.focus()
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {editor ? (
          <motion.div
            key="editor"
            initial={{ opacity: 0, x: 28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 28 }}
            transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
          >
            <LinkEditor target={editor} onDone={() => setEditor(null)} />
          </motion.div>
        ) : (
          <motion.div
            key="list"
            className="flex min-h-0 flex-col"
            initial={{ opacity: 0, x: -28 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -28 }}
            transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
          >
            <div className="p-3 pb-2">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-3" />
                <input
                  ref={searchRef}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter links"
                  className="h-9 w-full rounded-xl bg-fill pr-3 pl-9 text-sm text-fg outline-none placeholder:text-fg-3 focus:bg-fill-2"
                />
              </div>
            </div>

            <div className="min-h-[7.5rem] flex-1 overflow-y-auto px-2 pb-2">
              {items === undefined ? null : q ? (
                matches.length ? (
                  matches.map((m) => (
                    <Row key={m.id} item={m} ctx={ctx} sub={folderPath(all, m.id).join(' / ') || hostname(m.url ?? '')} flat />
                  ))
                ) : (
                  <Empty>No links match “{query}”.</Empty>
                )
              ) : all.length === 0 ? (
                <Empty>
                  <Link2 className="mx-auto mb-2 size-6 text-fg-3" />
                  Nothing here yet. Add your first link below.
                </Empty>
              ) : (
                <Tree parentId={ROOT} depth={0} ctx={ctx} />
              )}
            </div>

            <footer className="flex items-center gap-1.5 border-t border-sep p-2">
              <Button size="sm" variant="ghost" onClick={() => ctx.newIn('new-link', ROOT)}>
                <Plus className="size-4" /> Link
              </Button>
              <Button size="sm" variant="ghost" onClick={() => ctx.newIn('new-folder', ROOT)}>
                <FolderPlus className="size-4" /> Folder
              </Button>
              <div className="flex-1" />
              <Button size="sm" variant="ghost" onClick={onImport} title="Import your Chrome bookmarks">
                <BookmarkPlus className="size-4" /> Import
              </Button>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </Panel>
  )
}

function Empty({ children }: { children: ReactNode }) {
  return <div className="px-6 py-10 text-center text-sm text-fg-2">{children}</div>
}

function Tree({ parentId, depth, ctx }: { parentId: string; depth: number; ctx: Ctx }) {
  const siblings = ctx.byParent.get(parentId) ?? []
  return (
    <>
      {siblings.map((item) => (
        <Node key={item.id} item={item} siblings={siblings} depth={depth} ctx={ctx} />
      ))}
    </>
  )
}

function Node({ item, siblings, depth, ctx }: { item: LinkItem; siblings: LinkItem[]; depth: number; ctx: Ctx }) {
  const isOpen = ctx.expanded.has(item.id)
  return (
    <div>
      <Row item={item} ctx={ctx} depth={depth} siblings={siblings} />
      {item.kind === 'folder' && (
        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
              className="overflow-hidden"
            >
              {(ctx.byParent.get(item.id) ?? []).length ? (
                <Tree parentId={item.id} depth={depth + 1} ctx={ctx} />
              ) : (
                <div style={{ paddingLeft: 44 + depth * 16 }} className="py-1.5 text-xs text-fg-3">
                  Empty — drag links here
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  )
}

function Row({
  item,
  ctx,
  depth = 0,
  siblings = [],
  sub,
  flat,
}: {
  item: LinkItem
  ctx: Ctx
  depth?: number
  siblings?: LinkItem[]
  sub?: string
  flat?: boolean
}) {
  const isFolder = item.kind === 'folder'
  const count = isFolder ? countLinks(ctx.byParent, item.id) : 0
  const dropHere = ctx.drop?.id === item.id ? ctx.drop.pos : null

  const onDragOver = (e: DragEvent) => {
    if (!ctx.dragId || ctx.dragId === item.id) return
    e.preventDefault()
    const r = e.currentTarget.getBoundingClientRect()
    const y = (e.clientY - r.top) / r.height
    const pos: DropPos = isFolder && y > 0.25 && y < 0.75 ? 'into' : y < 0.5 ? 'before' : 'after'
    if (ctx.drop?.id !== item.id || ctx.drop.pos !== pos) ctx.setDrop({ id: item.id, pos })
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault()
    const { dragId, drop } = ctx
    ctx.setDragId(null)
    ctx.setDrop(null)
    if (!dragId || !drop || dragId === item.id) return
    if (drop.pos === 'into') {
      ctx.expand(item.id)
      return moveLink(dragId, item.id)
    }
    if (drop.pos === 'before') return moveLink(dragId, item.parentId, item.id)
    const rest = siblings.filter((s) => s.id !== dragId)
    const next = rest[rest.findIndex((s) => s.id === item.id) + 1]
    return moveLink(dragId, item.parentId, next?.id ?? null)
  }

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <div
          draggable={!flat}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move'
            ctx.setDragId(item.id)
          }}
          onDragEnd={() => (ctx.setDragId(null), ctx.setDrop(null))}
          onDragOver={flat ? undefined : onDragOver}
          onDrop={flat ? undefined : onDrop}
          onClick={(e) => (isFolder && !e.altKey ? ctx.toggle(item.id) : ctx.open(item, e))}
          style={{ paddingLeft: 8 + depth * 16 }}
          className={cn(
            'group relative flex h-11 cursor-default items-center gap-3 rounded-lg pr-2 transition-colors',
            'hover:bg-fill',
            ctx.dragId === item.id && 'opacity-40',
            dropHere === 'into' && 'bg-accent/10 ring-1 ring-accent/50',
            dropHere === 'before' && 'before:absolute before:inset-x-2 before:-top-px before:h-0.5 before:rounded before:bg-accent',
            dropHere === 'after' && 'after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded after:bg-accent',
          )}
        >
          {isFolder ? (
            <>
              <ChevronRight
                className={cn('size-3.5 shrink-0 text-fg-3 transition-transform', ctx.expanded.has(item.id) && 'rotate-90')}
              />
              <span className="grid size-7 shrink-0 place-items-center rounded-md bg-fill-2 text-fg-2">
                <Folder className="size-4" />
              </span>
            </>
          ) : (
            <>
              {!flat && <span className="w-3.5 shrink-0" />}
              <Favicon url={item.url!} title={item.title} />
            </>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-fg">{item.title}</div>
            {(sub || isFolder) && (
              <div className="truncate text-xs text-fg-2">{isFolder ? `${count} ${count === 1 ? 'link' : 'links'}` : sub}</div>
            )}
          </div>
          <div className="flex items-center opacity-0 transition-opacity group-hover:opacity-100">
            {isFolder && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={(e) => (e.stopPropagation(), ctx.open(item, e))}
              >
                Open all
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              aria-label="Edit"
              onClick={(e) => (e.stopPropagation(), ctx.edit(item))}
            >
              <Pencil className="size-3.5" />
            </Button>
          </div>
        </div>
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Content className="glass z-[70] min-w-48 rounded-xl p-1 text-footnote outline-none">
          {isFolder ? (
            <>
              <MenuItem icon={ExternalLink} onSelect={() => ctx.open(item, {})}>
                Open all links
              </MenuItem>
              <MenuItem icon={Plus} onSelect={() => ctx.newIn('new-link', item.id)}>
                Add link here
              </MenuItem>
              <MenuItem icon={FolderPlus} onSelect={() => ctx.newIn('new-folder', item.id)}>
                Add subfolder
              </MenuItem>
            </>
          ) : (
            <MenuItem icon={ExternalLink} onSelect={() => ctx.open(item, { metaKey: true })}>
              Open in new tab
            </MenuItem>
          )}
          <MenuItem icon={Pencil} onSelect={() => ctx.edit(item)}>
            Edit…
          </MenuItem>
          <ContextMenu.Separator className="my-1 h-px bg-sep" />
          <MenuItem icon={Trash2} danger onSelect={() => ctx.remove(item)}>
            Delete
          </MenuItem>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}

function MenuItem({
  icon: Icon,
  children,
  onSelect,
  danger,
}: {
  icon: typeof Pencil
  children: ReactNode
  onSelect: () => void
  danger?: boolean
}) {
  return (
    <ContextMenu.Item
      onSelect={onSelect}
      className={cn(
        'flex h-8 cursor-default items-center gap-2.5 rounded-md px-2.5 outline-none',
        'data-[highlighted]:bg-fill-2',
        danger && 'text-danger',
      )}
    >
      <Icon className="size-4" />
      {children}
    </ContextMenu.Item>
  )
}

export function Favicon({ url, title, size = 28 }: { url: string; title: string; size?: number }) {
  const [failed, setFailed] = useState(false)
  return (
    <span
      style={{ width: size, height: size }}
      className="grid shrink-0 place-items-center overflow-hidden rounded-md bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.12)]"
    >
      {failed ? (
        <span className="text-xs font-semibold text-neutral-500 uppercase">{title.slice(0, 1)}</span>
      ) : (
        <img src={faviconUrl(url, 64)} alt="" className="size-[70%]" onError={() => setFailed(true)} />
      )}
    </span>
  )
}
