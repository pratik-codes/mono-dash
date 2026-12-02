import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, ImagePlus, Shuffle, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Group, Row } from '@/components/ui/Group'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { toast } from '@/components/ui/Toast'
import { addUpload, favoriteDaily, removeBackground, shuffleDaily, type DailyMeta } from '@/db/backgrounds'
import { db, kvGet } from '@/db/db'
import { usePrefs } from '@/db/hooks'
import type { BackgroundItem, Prefs } from '@/db/schema'
import { cn } from '@/lib/cn'

function useObjectUrl(blob: Blob | undefined) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!blob) return setUrl(undefined)
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}

export function BackgroundPage() {
  const { prefs, set } = usePrefs()
  const library = useLiveQuery(() => db.backgrounds.orderBy('createdAt').reverse().toArray(), [])
  const meta = useLiveQuery(async () => (await kvGet<DailyMeta>('daily-bg-meta')) ?? null, [])
  const [busy, setBusy] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const isFavorite = !!library?.some((b) => b.url === meta?.url && b.favorite)

  async function shuffle() {
    setBusy(true)
    try {
      await shuffleDaily(prefs)
      set('backgroundMode', 'daily')
    } catch {
      toast('Couldn’t load a photo. Check your connection.')
    } finally {
      setBusy(false)
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true)
    try {
      const added = await Promise.all([...files].filter((f) => f.type.startsWith('image/')).map(addUpload))
      if (added[0]) {
        set('pinnedBackgroundId', added[0].id)
        set('backgroundMode', 'pinned')
      }
      toast(`Added ${added.length} ${added.length === 1 ? 'photo' : 'photos'}`)
    } catch {
      toast('That image couldn’t be read')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Group title="Source">
        <Row label="Wallpaper">
          <Segmented
            value={prefs.backgroundMode}
            onChange={(v) => set('backgroundMode', v)}
            options={[
              { value: 'daily', label: 'Daily photo' },
              { value: 'pinned', label: 'My photo' },
              { value: 'gradient', label: 'Gradient' },
            ]}
          />
        </Row>
        {prefs.backgroundMode === 'daily' && (
          <>
            <Row label="Photo provider" hint={meta?.credit ?? 'A new photo each day, cached for offline use.'}>
              <Segmented
                value={prefs.backgroundProvider}
                onChange={(v) => set('backgroundProvider', v)}
                options={[
                  { value: 'picsum', label: 'Picsum' },
                  { value: 'unsplash', label: 'Unsplash' },
                ]}
              />
            </Row>
            {prefs.backgroundProvider === 'unsplash' && (
              <>
                <Row label="Access key" hint="Free key from unsplash.com/developers. Stored only on this device.">
                  <Input
                    type="password"
                    value={prefs.unsplashKey}
                    onChange={(e) => set('unsplashKey', e.target.value)}
                    placeholder="Paste key"
                    className="h-8 w-52"
                  />
                </Row>
                <Row label="Topic">
                  <Input
                    value={prefs.unsplashQuery}
                    onChange={(e) => set('unsplashQuery', e.target.value)}
                    placeholder="landscape nature"
                    className="h-8 w-52"
                  />
                </Row>
              </>
            )}
            <Row label="Today’s photo">
              <Button size="sm" onClick={shuffle} disabled={busy}>
                <Shuffle className="size-3.5" /> Shuffle
              </Button>
              <Button size="sm" onClick={() => favoriteDaily()} disabled={!meta}>
                <Heart className={cn('size-3.5', isFavorite && 'fill-current text-danger')} />
                {isFavorite ? 'Saved' : 'Save'}
              </Button>
            </Row>
          </>
        )}
        <Row label="Dim photo" hint="Darkens the wallpaper so text stays readable.">
          <input
            type="range"
            min={0}
            max={60}
            value={prefs.dim}
            onChange={(e) => set('dim', Number(e.target.value))}
            className="w-40 accent-[var(--accent)]"
            aria-label="Dim photo"
          />
          <span className="tabular w-9 text-right text-xs text-fg-2">{prefs.dim}%</span>
        </Row>
      </Group>

      <section>
        <div className="mb-2 flex items-center justify-between px-3">
          <h3 className="text-xs font-medium tracking-wide text-fg-2 uppercase">Library</h3>
          <Button size="sm" variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
            <ImagePlus className="size-3.5" /> Upload
          </Button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
        </div>
        {library && library.length === 0 ? (
          <div className="rounded-xl border border-dashed border-sep px-6 py-10 text-center text-sm text-fg-2">
            Upload your own photos, or save the daily photo to keep it here.
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-3">
            {library?.map((b) => (
              <Thumb
                key={b.id}
                item={b}
                active={prefs.backgroundMode === 'pinned' && prefs.pinnedBackgroundId === b.id}
                onSelect={() => (set('pinnedBackgroundId', b.id), set('backgroundMode', 'pinned'))}
                onDelete={() => removeBackground(b.id, prefs as Prefs)}
              />
            ))}
          </div>
        )}
      </section>
    </>
  )
}

function Thumb({
  item,
  active,
  onSelect,
  onDelete,
}: {
  item: BackgroundItem
  active: boolean
  onSelect: () => void
  onDelete: () => void
}) {
  const url = useObjectUrl(item.thumb ?? item.blob)
  return (
    <div
      className={cn(
        'group relative aspect-video overflow-hidden rounded-xl bg-fill ring-2 ring-transparent transition',
        active && 'ring-accent',
      )}
    >
      <button onClick={onSelect} className="absolute inset-0" aria-label="Use this wallpaper">
        {url && <img src={url} alt="" className="size-full object-cover transition group-hover:scale-105" />}
      </button>
      {item.favorite === 1 && <Heart className="pointer-events-none absolute top-1.5 left-1.5 size-3.5 fill-white text-white drop-shadow" />}
      <button
        aria-label="Delete"
        onClick={onDelete}
        className="absolute top-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-black/50 text-white opacity-0 backdrop-blur transition group-hover:opacity-100 hover:bg-black/70"
      >
        <Trash2 className="size-3" />
      </button>
    </div>
  )
}
