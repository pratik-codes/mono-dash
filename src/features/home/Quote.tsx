import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, Shuffle } from 'lucide-react'
import { useEffect } from 'react'
import { toast } from '@/components/ui/Toast'
import { db, kvGet } from '@/db/db'
import { getTodaysQuote, shuffleQuote, toggleFavoriteByText } from '@/db/quotes'
import type { Prefs } from '@/db/schema'
import { cn } from '@/lib/cn'

interface Cached {
  quote: { text: string; author: string }
}

/** Tertiary content: quiet, readable, centred. Author is always visible; actions appear on hover. */
export function Quote({ prefs }: { prefs: Prefs }) {
  const cached = useLiveQuery(() => kvGet<Cached>('quote'), [])
  const quote = cached?.quote

  useEffect(() => {
    getTodaysQuote(prefs.quoteSource).catch(() => {})
  }, [prefs.quoteSource])

  const isFavorite = useLiveQuery(
    async () => (quote ? (await db.quotes.filter((q) => q.text === quote.text && q.favorite === 1).count()) > 0 : false),
    [quote?.text],
  )

  if (!quote) return null
  const action =
    'pointer-events-auto grid size-7 place-items-center rounded-full transition-colors hover:bg-white/15 focus-visible:bg-white/15'
  return (
    <figure data-tour="quote" className="text-on-wallpaper group mx-auto text-center">
      <blockquote className="mx-auto max-w-[34rem] text-[clamp(1rem,0.9rem+0.45vw,1.3rem)] leading-snug font-medium tracking-[-0.005em] text-balance">
        “{quote.text}”
      </blockquote>
      <figcaption className="mt-1.5 flex justify-center text-footnote">
        <span className="relative opacity-70">
          {quote.author}
          <span className="absolute top-1/2 left-full ml-1 flex -translate-y-1/2 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100">
            <button
              aria-label={isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              onClick={() => toggleFavoriteByText(quote.text, quote.author)}
              className={action}
            >
              <Heart className={cn('size-3.5', isFavorite && 'fill-current')} />
            </button>
            <button
              aria-label="Another quote"
              onClick={() => shuffleQuote(prefs.quoteSource).catch(() => toast('Couldn’t fetch a new quote'))}
              className={action}
            >
              <Shuffle className="size-3.5" />
            </button>
          </span>
        </span>
      </figcaption>
    </figure>
  )
}
