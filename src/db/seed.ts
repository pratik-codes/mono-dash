import { db } from './db'
import { addFolder, addLink } from './links'
import { builtinQuoteRows } from './quotes'

/** First-run content. Runs once; safe to call on every boot. */
export async function seedIfNeeded() {
  const seeded = await db.kv.get('seeded')
  if (seeded) return
  await db.transaction('rw', db.links, db.quotes, db.kv, async () => {
    if (await db.kv.get('seeded')) return
    await db.quotes.bulkPut(builtinQuoteRows())
    await addLink({ title: 'GitHub', url: 'github.com' })
    await addLink({ title: 'YouTube', url: 'youtube.com' })
    await addLink({ title: 'X', url: 'x.com' })
    const reading = await addFolder({ title: 'Reading' })
    await addLink({ title: 'Hacker News', url: 'news.ycombinator.com', parentId: reading.id })
    await addLink({ title: 'Lobsters', url: 'lobste.rs', parentId: reading.id })
    await db.kv.put({ key: 'seeded', value: Date.now() })
  })
}
