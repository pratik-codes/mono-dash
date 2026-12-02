import { db, kvGet, kvSet, uid } from './db'
import type { Prefs, QuoteItem } from './schema'

export const BUILTIN_QUOTES: Array<[string, string]> = [
  ['The best way out is always through.', 'Robert Frost'],
  ['Well begun is half done.', 'Aristotle'],
  ['What we think, we become.', 'Buddha'],
  ['Simplicity is the ultimate sophistication.', 'Leonardo da Vinci'],
  ['Stay hungry, stay foolish.', 'Steve Jobs'],
  ['Done is better than perfect.', 'Sheryl Sandberg'],
  ['You miss 100% of the shots you don’t take.', 'Wayne Gretzky'],
  ['Make it work, make it right, make it fast.', 'Kent Beck'],
  ['The only way to do great work is to love what you do.', 'Steve Jobs'],
  ['Focus is saying no to a hundred other good ideas.', 'Steve Jobs'],
  ['Action is the foundational key to all success.', 'Pablo Picasso'],
  ['It always seems impossible until it is done.', 'Nelson Mandela'],
  ['Quality is not an act, it is a habit.', 'Will Durant'],
  ['Small deeds done are better than great deeds planned.', 'Peter Marshall'],
  ['Do what you can, with what you have, where you are.', 'Theodore Roosevelt'],
  ['Energy and persistence conquer all things.', 'Benjamin Franklin'],
  ['The secret of getting ahead is getting started.', 'Mark Twain'],
  ['Less, but better.', 'Dieter Rams'],
  ['Design is not just what it looks like. Design is how it works.', 'Steve Jobs'],
  ['First, solve the problem. Then, write the code.', 'John Johnson'],
  ['Discipline is choosing between what you want now and what you want most.', 'Abraham Lincoln'],
  ['Continuous improvement is better than delayed perfection.', 'Mark Twain'],
  ['Amateurs sit and wait for inspiration; the rest of us just get up and go to work.', 'Stephen King'],
  ['The future depends on what you do today.', 'Mahatma Gandhi'],
]

export function builtinQuoteRows(): QuoteItem[] {
  return BUILTIN_QUOTES.map(([text, author], i) => ({
    id: `builtin-${i}`,
    text,
    author,
    source: 'builtin',
    favorite: 0,
    createdAt: 0,
  }))
}

export async function addCustomQuote(text: string, author: string) {
  const t = text.trim()
  if (!t) throw new Error('Quote is empty')
  await db.quotes.add({
    id: uid(),
    text: t,
    author: author.trim() || 'Unknown',
    source: 'custom',
    favorite: 0,
    createdAt: Date.now(),
  })
}

export async function toggleQuoteFavorite(q: QuoteItem) {
  await db.quotes.update(q.id, { favorite: q.favorite ? 0 : 1 })
}

export async function removeQuote(id: string) {
  await db.quotes.delete(id)
}

const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

interface Cached {
  day: string
  source: Prefs['quoteSource']
  quote: { text: string; author: string }
}

/** ZenQuotes (keyless). `today` is stable for the day, `random` is used for shuffle. */
async function fetchRemoteQuote(endpoint: 'today' | 'random' = 'today'): Promise<{ text: string; author: string }> {
  const res = await fetch(`https://zenquotes.io/api/${endpoint}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`Quote API ${res.status}`)
  const [item] = (await res.json()) as Array<{ q: string; a: string }>
  // On rate-limit the API answers 200 with a notice attributed to itself.
  if (!item?.q || item.a === 'zenquotes.io') throw new Error('Quote API rate limited')
  return { text: item.q, author: item.a }
}

async function pickLocal(source: 'favorites' | 'custom' | 'builtin') {
  let rows: QuoteItem[]
  if (source === 'favorites') rows = await db.quotes.where('favorite').equals(1).toArray()
  else if (source === 'custom') rows = await db.quotes.where('source').equals('custom').toArray()
  else rows = await db.quotes.where('source').equals('builtin').toArray()
  if (!rows.length) rows = await db.quotes.where('source').equals('builtin').toArray()
  const fallback = builtinQuoteRows()
  const pool = rows.length ? rows : fallback
  // Stable for the whole day.
  const seed = [...dayKey()].reduce((a, c) => a + c.charCodeAt(0), 0)
  const q = pool[seed % pool.length]!
  return { text: q.text, author: q.author }
}

/**
 * Resolve today's quote. Cached per day + source so opening a tab is instant;
 * remote failures fall back to the local pool.
 */
export async function getTodaysQuote(source: Prefs['quoteSource']) {
  const cached = await kvGet<Cached>('quote')
  if (cached && cached.day === dayKey() && cached.source === source) return cached.quote
  let quote: { text: string; author: string }
  if (source === 'remote') {
    try {
      quote = await fetchRemoteQuote()
    } catch {
      // Show the last good one if we have it, otherwise a built-in.
      return cached?.quote ?? (await pickLocal('builtin'))
    }
  } else {
    quote = await pickLocal(source)
  }
  await kvSet('quote', { day: dayKey(), source, quote } satisfies Cached)
  return quote
}

/** Roll a fresh quote for the current source (the "shuffle" action). */
export async function shuffleQuote(source: Prefs['quoteSource']) {
  let quote: { text: string; author: string }
  if (source === 'remote') {
    quote = await fetchRemoteQuote('random')
  } else {
    const rows =
      source === 'favorites'
        ? await db.quotes.where('favorite').equals(1).toArray()
        : await db.quotes.where('source').equals(source === 'custom' ? 'custom' : 'builtin').toArray()
    const pool = rows.length ? rows : builtinQuoteRows()
    const q = pool[Math.floor(Math.random() * pool.length)]!
    quote = { text: q.text, author: q.author }
  }
  await kvSet('quote', { day: dayKey(), source, quote } satisfies Cached)
  return quote
}

/** Favourite (or un-favourite) whatever quote is on screen, adding it to the library if needed. */
export async function toggleFavoriteByText(text: string, author: string) {
  const existing = await db.quotes.filter((q) => q.text === text).first()
  if (existing) return toggleQuoteFavorite(existing)
  await db.quotes.add({ id: uid(), text, author, source: 'remote', favorite: 1, createdAt: Date.now() })
}
