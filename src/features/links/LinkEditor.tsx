import { ChevronLeft } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { db } from '@/db/db'
import { addFolder, addLink, moveLink, normalizeUrl, updateLink } from '@/db/links'
import { ROOT, type LinkItem } from '@/db/schema'
import { faviconUrl, hostname } from '@/lib/favicon'
import { folderOptions } from './tree'

export type EditorTarget =
  | { mode: 'new-link'; parentId: string }
  | { mode: 'new-folder'; parentId: string }
  | { mode: 'edit'; item: LinkItem }

export function LinkEditor({ target, onDone }: { target: EditorTarget; onDone: () => void }) {
  const isFolder = target.mode === 'new-folder' || (target.mode === 'edit' && target.item.kind === 'folder')
  const editing = target.mode === 'edit' ? target.item : null
  const [title, setTitle] = useState(editing?.title ?? '')
  const [url, setUrl] = useState(editing?.url ?? '')
  const [parentId, setParentId] = useState(editing?.parentId ?? (target as { parentId?: string }).parentId ?? ROOT)
  const [error, setError] = useState('')
  const all = useLiveQuery(() => db.links.toArray(), [])
  const folders = folderOptions(all ?? [], editing?.kind === 'folder' ? editing.id : undefined)
  const normalized = normalizeUrl(url)

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      if (editing) {
        const name = title.trim() || (isFolder ? 'Untitled folder' : hostname(url))
        await updateLink(editing.id, isFolder ? { title: name } : { title: name, url })
        if (parentId !== editing.parentId) await moveLink(editing.id, parentId)
      } else if (isFolder) await addFolder({ title, parentId })
      else await addLink({ title, url, parentId })
      onDone()
    } catch {
      setError('That doesn’t look like a valid web address.')
    }
  }

  const heading = editing ? `Edit ${isFolder ? 'folder' : 'link'}` : isFolder ? 'New folder' : 'New link'

  return (
    <form onSubmit={submit} className="flex flex-col">
      <header className="relative flex h-11 items-center gap-1 px-3 pt-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone} className="-ml-1 pr-2 pl-1.5 text-accent">
          <ChevronLeft className="size-4" /> Links
        </Button>
        <h2 className="pointer-events-none absolute inset-x-0 top-2 flex h-9 items-center justify-center text-base font-semibold">{heading}</h2>
      </header>
      <div className="flex flex-col gap-3 px-4 pt-3 pb-4">
        {!isFolder && (
          <label className="flex flex-col gap-1.5">
            <span className="px-1 text-xs font-medium text-fg-2">Address</span>
            <div className="relative">
              <Input
                autoFocus={!editing}
                value={url}
                onChange={(e) => (setUrl(e.target.value), setError(''))}
                placeholder="example.com"
                inputMode="url"
                className="pl-10"
              />
              <div className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2">
                {normalized && <img src={faviconUrl(normalized)} alt="" className="size-5 rounded" />}
              </div>
            </div>
          </label>
        )}
        <label className="flex flex-col gap-1.5">
          <span className="px-1 text-xs font-medium text-fg-2">Title</span>
          <Input
            autoFocus={isFolder || !!editing}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isFolder ? 'Folder name' : 'Optional — defaults to the site name'}
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="px-1 text-xs font-medium text-fg-2">Location</span>
          <select
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="h-9 rounded-xl bg-fill px-3 text-sm text-fg outline-none focus:ring-2 focus:ring-accent/60"
          >
            <option value={ROOT}>Top level</option>
            {folders.map((f) => (
              <option key={f.id} value={f.id}>
                {'\u00A0\u00A0'.repeat(f.depth)}
                {f.title}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="px-1 text-xs text-danger">{error}</p>}
        <div className="mt-1 flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!isFolder && !url.trim()}>
            {editing ? 'Save' : 'Add'}
          </Button>
        </div>
      </div>
    </form>
  )
}
