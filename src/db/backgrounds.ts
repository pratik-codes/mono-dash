import { db, kvGet, kvSet, uid } from './db'
import { resizeImage } from './image'
import type { BackgroundItem, Prefs } from './schema'

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export interface DailyMeta {
  day: string
  provider: Prefs['backgroundProvider']
  query: string
  /** Source URL, so it can be added to the library without re-downloading. */
  url: string
  credit?: string
}

interface Remote {
  blob: Blob
  url: string
  credit?: string
}

function targetSize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = Math.min(2560, Math.round(screen.width * dpr))
  return { w, h: Math.round((w * 9) / 16) }
}

async function download(url: string): Promise<Blob> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Image ${res.status}`)
  return res.blob()
}

export async function fetchRemote(
  prefs: Pick<Prefs, 'backgroundProvider' | 'unsplashKey' | 'unsplashQuery'>,
  seed: string,
): Promise<Remote> {
  const { w, h } = targetSize()
  if (prefs.backgroundProvider === 'unsplash' && prefs.unsplashKey.trim()) {
    const api = new URL('https://api.unsplash.com/photos/random')
    api.searchParams.set('orientation', 'landscape')
    if (prefs.unsplashQuery.trim()) api.searchParams.set('query', prefs.unsplashQuery.trim())
    const res = await fetch(api, {
      headers: { Authorization: `Client-ID ${prefs.unsplashKey.trim()}` },
    })
    if (!res.ok) throw new Error(`Unsplash ${res.status}`)
    const data = (await res.json()) as {
      urls: { raw: string }
      user?: { name?: string }
    }
    const url = `${data.urls.raw}&w=${w}&q=80&fm=jpg&fit=crop`
    return { blob: await download(url), url, credit: data.user?.name ? `Photo by ${data.user.name} on Unsplash` : undefined }
  }
  const url = `https://picsum.photos/seed/${encodeURIComponent(seed)}/${w}/${h}`
  return { blob: await download(url), url, credit: 'Photo via Picsum' }
}

export async function readCachedDaily() {
  const [meta, blob] = await Promise.all([
    kvGet<DailyMeta>('daily-bg-meta'),
    kvGet<Blob>('daily-bg-blob'),
  ])
  return meta && blob ? { meta, blob } : undefined
}

async function writeDaily(remote: Remote, prefs: Prefs, day = dayKey()) {
  const meta: DailyMeta = {
    day,
    provider: prefs.backgroundProvider,
    query: prefs.unsplashQuery,
    url: remote.url,
    credit: remote.credit,
  }
  await Promise.all([kvSet('daily-bg-blob', remote.blob), kvSet('daily-bg-meta', meta)])
  return { meta, blob: remote.blob }
}

export function isDailyFresh(meta: DailyMeta, prefs: Prefs) {
  return (
    meta.day === dayKey() &&
    meta.provider === prefs.backgroundProvider &&
    (meta.provider === 'picsum' || meta.query === prefs.unsplashQuery)
  )
}

/** Download today's wallpaper and cache it. Throws when offline. */
export async function refreshDaily(prefs: Prefs) {
  return writeDaily(await fetchRemote(prefs, dayKey()), prefs)
}

/** Pick a brand-new random wallpaper ("shuffle"). */
export async function shuffleDaily(prefs: Prefs) {
  return writeDaily(await fetchRemote(prefs, uid()), prefs)
}

export async function addUpload(file: File) {
  const [blob, thumb] = await Promise.all([resizeImage(file, 2560), resizeImage(file, 480, 0.8)])
  const item: BackgroundItem = {
    id: uid(),
    kind: 'upload',
    blob,
    thumb,
    favorite: 0,
    createdAt: Date.now(),
  }
  await db.backgrounds.add(item)
  return item
}

/** Save the current daily wallpaper into the library as a favourite. */
export async function favoriteDaily() {
  const cached = await readCachedDaily()
  if (!cached) return
  const existing = cached.meta.url
    ? await db.backgrounds.filter((b) => b.url === cached.meta.url).first()
    : undefined
  if (existing) {
    await db.backgrounds.update(existing.id, { favorite: existing.favorite ? 0 : 1 })
    return
  }
  const thumb = await resizeImage(cached.blob, 480, 0.8)
  await db.backgrounds.add({
    id: uid(),
    kind: 'remote',
    blob: cached.blob,
    thumb,
    url: cached.meta.url,
    credit: cached.meta.credit,
    favorite: 1,
    createdAt: Date.now(),
  })
}

export async function removeBackground(id: string, prefs?: Prefs) {
  await db.backgrounds.delete(id)
  if (prefs?.pinnedBackgroundId === id) {
    await db.prefs.bulkPut([
      { key: 'pinnedBackgroundId', value: null },
      { key: 'backgroundMode', value: 'daily' },
    ])
  }
}
