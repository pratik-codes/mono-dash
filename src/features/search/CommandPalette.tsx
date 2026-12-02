import { Command } from 'cmdk'
import { useLiveQuery } from 'dexie-react-hooks'
import { Folder, Globe, Link2, Search, Settings, Timer } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Kbd } from '@/components/ui/Kbd'
import { Panel } from '@/components/ui/Panel'
import { db } from '@/db/db'
import { usePrefs } from '@/db/hooks'
import { urlsIn, normalizeUrl } from '@/db/links'
import { SEARCH_ENGINES, type LinkItem } from '@/db/schema'
import { Favicon } from '@/features/links/LinksPanel'
import { openAll, openUrl } from '@/features/links/open'
import { folderPath } from '@/features/links/tree'
import { hostname } from '@/lib/favicon'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAction: (action: 'settings' | 'focus' | 'links') => void
}

/** Spotlight-style palette: your links, folders, quick actions, then the web. */
export function CommandPalette({ open, onOpenChange, onAction }: Props) {
  const items = useLiveQuery(() => db.links.toArray(), []) ?? []
  const { prefs } = usePrefs()
  const [query, setQuery] = useState('')
  const q = query.trim()
  const engine = SEARCH_ENGINES[prefs.searchEngine]
  const directUrl = q && !/\s/.test(q) && /\./.test(q) ? normalizeUrl(q) : null

  const done = (fn: () => void) => () => {
    onOpenChange(false)
    fn()
  }
  const run = (item: LinkItem) =>
    done(async () => {
      if (item.kind === 'link' && item.url) return openUrl(item.url, prefs.openLinksInNewTab)
      openAll(await urlsIn(item.id))
    })

  return (
    <Panel
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o)
        if (!o) setTimeout(() => setQuery(''), 200)
      }}
      title="Search"
      placement="top"
      className="w-[min(40rem,100%)] overflow-hidden"
    >
      <Command loop className="flex max-h-[min(32.5rem,70vh)] flex-col" label="Search">
        <div className="flex items-center gap-3 border-b border-sep px-4">
          <Search className="size-[1.125rem] shrink-0 text-fg-2" />
          <Command.Input
            autoFocus
            value={query}
            onValueChange={setQuery}
            placeholder={`Search links, or the web with ${engine.name}`}
            className="h-14 flex-1 bg-transparent text-title text-fg outline-none placeholder:text-fg-3"
          />
          <Kbd>esc</Kbd>
        </div>
        <Command.List className="overflow-y-auto p-2">
          <Command.Empty className="px-4 py-6 text-center text-sm text-fg-2">No matches.</Command.Empty>

          {items.length > 0 && (
            <Group heading="Links">
              {items
                .filter((i) => i.kind === 'link')
                .sort((a, b) => a.title.localeCompare(b.title))
                .map((i) => (
                  <Item
                    key={i.id}
                    value={`${i.title} ${hostname(i.url ?? '')} ${folderPath(items, i.id).join(' ')}`}
                    onSelect={run(i)}
                    icon={<Favicon url={i.url!} title={i.title} size={26} />}
                    title={i.title}
                    sub={folderPath(items, i.id).join(' / ') || hostname(i.url ?? '')}
                  />
                ))}
            </Group>
          )}

          {items.some((i) => i.kind === 'folder') && (
            <Group heading="Folders">
              {items
                .filter((i) => i.kind === 'folder')
                .map((i) => (
                  <Item
                    key={i.id}
                    value={`folder ${i.title}`}
                    onSelect={run(i)}
                    icon={<Glyph><Folder className="size-4" /></Glyph>}
                    title={`Open all in ${i.title}`}
                  />
                ))}
            </Group>
          )}

          <Group heading="Actions">
            <Item value="settings preferences" onSelect={done(() => onAction('settings'))} icon={<Glyph><Settings className="size-4" /></Glyph>} title="Open settings" />
            <Item value="focus pomodoro timer" onSelect={done(() => onAction('focus'))} icon={<Glyph><Timer className="size-4" /></Glyph>} title="Start a focus session" />
            <Item value="links manage add" onSelect={done(() => onAction('links'))} icon={<Glyph><Link2 className="size-4" /></Glyph>} title="Manage links" />
          </Group>

          {q && (
            <Group heading="Web" forceMount>
              {directUrl && (
                <Item
                  forceMount
                  value={`open ${q}`}
                  onSelect={done(() => openUrl(directUrl, prefs.openLinksInNewTab))}
                  icon={<Glyph><Globe className="size-4" /></Glyph>}
                  title={`Go to ${hostname(directUrl)}`}
                />
              )}
              <Item
                forceMount
                value={`search web ${q}`}
                onSelect={done(() => openUrl(engine.url + encodeURIComponent(q), prefs.openLinksInNewTab))}
                icon={<Glyph><Search className="size-4" /></Glyph>}
                title={`Search ${engine.name} for “${q}”`}
              />
            </Group>
          )}
        </Command.List>
      </Command>
    </Panel>
  )
}

function Group({ heading, children, forceMount }: { heading: string; children: ReactNode; forceMount?: boolean }) {
  return (
    <Command.Group
      heading={heading}
      forceMount={forceMount}
      className="mb-1 [&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-wide [&_[cmdk-group-heading]]:text-fg-2 [&_[cmdk-group-heading]]:uppercase"
    >
      {children}
    </Command.Group>
  )
}

const Glyph = ({ children }: { children: ReactNode }) => (
  <span className="grid size-[1.625rem] shrink-0 place-items-center rounded-md bg-fill-2 text-fg-2">{children}</span>
)

function Item({
  value,
  icon,
  title,
  sub,
  onSelect,
  forceMount,
}: {
  value: string
  icon: ReactNode
  title: string
  sub?: string
  onSelect: () => void
  forceMount?: boolean
}) {
  return (
    <Command.Item
      value={value}
      forceMount={forceMount}
      onSelect={onSelect}
      className="flex h-11 cursor-default items-center gap-3 rounded-lg px-3 text-sm text-fg data-[selected=true]:bg-fill-2"
    >
      {icon}
      <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
      {sub && <span className="max-w-[40%] truncate text-xs text-fg-2">{sub}</span>}
    </Command.Item>
  )
}
