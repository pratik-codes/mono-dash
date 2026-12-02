import { db } from './db'

const VERSION = 1

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

const fromDataUrl = async (url: string) => (await fetch(url)).blob()

export async function exportAll() {
  const [links, prefs, quotes, analytics, backgrounds, stashes] = await Promise.all([
    db.links.toArray(),
    db.prefs.toArray(),
    db.quotes.toArray(),
    db.analytics.toArray(),
    db.backgrounds.toArray(),
    db.stashes.toArray(),
  ])
  const bgs = await Promise.all(
    backgrounds.map(async (b) => ({
      ...b,
      blob: b.blob ? await toDataUrl(b.blob) : undefined,
      thumb: b.thumb ? await toDataUrl(b.thumb) : undefined,
    })),
  )
  const payload = { app: 'mono-dash', version: VERSION, exportedAt: Date.now(), links, prefs, quotes, analytics, stashes, backgrounds: bgs }
  return new Blob([JSON.stringify(payload)], { type: 'application/json' })
}

export async function importAll(file: File) {
  const data = JSON.parse(await file.text())
  if (data?.app !== 'mono-dash' || data.version !== VERSION) throw new Error('Not a mono-dash backup')
  const backgrounds = await Promise.all(
    (data.backgrounds ?? []).map(async (b: Record<string, unknown>) => ({
      ...b,
      blob: typeof b.blob === 'string' ? await fromDataUrl(b.blob) : undefined,
      thumb: typeof b.thumb === 'string' ? await fromDataUrl(b.thumb) : undefined,
    })),
  )
  await db.transaction('rw', [db.links, db.prefs, db.quotes, db.analytics, db.backgrounds, db.stashes, db.kv], async () => {
    await Promise.all([db.links.clear(), db.prefs.clear(), db.quotes.clear(), db.analytics.clear(), db.backgrounds.clear(), db.stashes.clear()])
    await db.links.bulkPut(data.links ?? [])
    await db.prefs.bulkPut(data.prefs ?? [])
    // Backups from before onboarding existed: don't greet a restored profile as a new user.
    if (!(data.prefs ?? []).some((p: { key: string }) => p.key === 'onboarded')) {
      await db.prefs.put({ key: 'onboarded', value: true })
    }
    await db.quotes.bulkPut(data.quotes ?? [])
    await db.analytics.bulkPut(data.analytics ?? [])
    await db.backgrounds.bulkPut(backgrounds as never[])
    await db.stashes.bulkPut(data.stashes ?? [])
    await db.kv.put({ key: 'seeded', value: Date.now() })
    // Drop cached remote content so it is re-resolved with the imported prefs.
    await db.kv.bulkDelete(['quote', 'daily-bg-meta', 'daily-bg-blob'])
  })
}

export async function resetAll() {
  await db.delete()
  location.reload()
}
