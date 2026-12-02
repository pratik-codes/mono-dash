import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronRight, Layers, RotateCcw, Trash2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/components/ui/Toast'
import { db } from '@/db/db'
import type { Stash } from '@/db/schema'
import { cn } from '@/lib/cn'
import { faviconUrl, hostname } from '@/lib/favicon'
import { deleteStash, restoreStash } from '@/features/stash/stash'
import { stashNow } from '@/features/stash/stashNow'

const formatWhen = (t: number) =>
  new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function StashPage() {
  const stashes = useLiveQuery(() => db.stashes.orderBy('createdAt').reverse().toArray(), [])

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4 rounded-xl bg-fill/60 p-4">
        <p className="text-sm leading-snug text-fg-2">
          Save every tab in this window and close them. Restore the whole set any time.
        </p>
        <Button variant="primary" className="shrink-0" onClick={stashNow}>
          <Layers className="size-4" /> Stash all tabs
        </Button>
      </div>

      {stashes && stashes.length === 0 && (
        <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-sep px-6 py-12 text-center">
          <Layers className="mb-2 size-6 text-fg-3" />
          <div className="text-sm font-medium">No stashes yet</div>
          <div className="text-xs text-fg-2">Stashed tab sets will appear here, newest first.</div>
        </div>
      )}

      <ul className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {stashes?.map((s) => (
            <StashRow key={s.id} stash={s} />
          ))}
        </AnimatePresence>
      </ul>
    </>
  )
}

function StashRow({ stash }: { stash: Stash }) {
  const [open, setOpen] = useState(false)
  const n = stash.tabs.length
  const hosts = [...new Set(stash.tabs.map((t) => hostname(t.url)))]

  function remove() {
    deleteStash(stash.id)
    toast('Stash deleted', { label: 'Undo', onClick: () => void db.stashes.put(stash) })
  }

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
      className="overflow-hidden rounded-xl bg-fill/60"
    >
      <div className="flex items-center gap-3 p-3">
        <button
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-label={open ? 'Hide tabs' : 'Show tabs'}
          className="grid size-7 shrink-0 place-items-center rounded-lg text-fg-2 transition hover:bg-fill-2 hover:text-fg"
        >
          <ChevronRight className={cn('size-4 transition-transform', open && 'rotate-90')} />
        </button>
        <div className="flex shrink-0 -space-x-2">
          {stash.tabs.slice(0, 4).map((t, i) => (
            <img
              key={i}
              src={faviconUrl(t.url)}
              alt=""
              className="size-6 rounded-md bg-white object-contain p-0.5 ring-2 ring-[var(--surface-solid)]"
            />
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-medium">{formatWhen(stash.createdAt)}</div>
          <div className="truncate text-xs text-fg-2">
            {n} {n === 1 ? 'tab' : 'tabs'} · {hosts.slice(0, 3).join(', ')}
            {hosts.length > 3 && ` +${hosts.length - 3}`}
          </div>
        </div>
        <Button size="sm" onClick={() => restoreStash(stash)}>
          <RotateCcw className="size-3.5" /> Restore
        </Button>
        <Button size="sm" variant="ghost" className="size-8 px-0 text-fg-2 hover:text-danger" aria-label="Delete stash" onClick={remove}>
          <Trash2 className="size-4" />
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.32, 0.72, 0, 1] }}
            className="overflow-hidden border-t border-sep"
          >
            {stash.tabs.map((t, i) => (
              <li key={i}>
                <button
                  onClick={() => chrome.tabs.create({ url: t.url, pinned: t.pinned })}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-fill"
                >
                  <img src={faviconUrl(t.url)} alt="" className="ml-10 size-4 shrink-0 rounded-sm" />
                  <span className="min-w-0 flex-1 truncate text-footnote">{t.title}</span>
                  <span className="shrink-0 text-xs text-fg-3">{hostname(t.url)}</span>
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.li>
  )
}
