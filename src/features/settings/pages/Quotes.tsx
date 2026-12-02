import { useLiveQuery } from 'dexie-react-hooks'
import { Heart, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Group, Row } from '@/components/ui/Group'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { toast } from '@/components/ui/Toast'
import { db } from '@/db/db'
import { usePrefs } from '@/db/hooks'
import { addCustomQuote, removeQuote, toggleQuoteFavorite } from '@/db/quotes'
import type { Prefs, QuoteItem } from '@/db/schema'
import { cn } from '@/lib/cn'

type Tab = 'favorites' | 'mine' | 'builtin'

export function QuotesPage() {
  const { prefs, set } = usePrefs()
  const quotes = useLiveQuery(() => db.quotes.toArray(), [])
  const [tab, setTab] = useState<Tab>('favorites')
  const [text, setText] = useState('')
  const [author, setAuthor] = useState('')

  const list = (quotes ?? []).filter((q) =>
    tab === 'favorites' ? q.favorite === 1 : tab === 'mine' ? q.source === 'custom' : q.source === 'builtin',
  )

  async function add(e: FormEvent) {
    e.preventDefault()
    try {
      await addCustomQuote(text, author)
      setText('')
      setAuthor('')
      setTab('mine')
    } catch {
      toast('Write a quote first')
    }
  }

  return (
    <>
      <Group title="Source" footer="Online quotes are fetched once a day. If you’re offline, built-in quotes are used.">
        <Row label="Show quotes from">
          <select
            value={prefs.quoteSource}
            onChange={(e) => set('quoteSource', e.target.value as Prefs['quoteSource'])}
            className="h-8 rounded-lg bg-fill px-2.5 text-sm text-fg outline-none focus:ring-2 focus:ring-accent/60"
          >
            <option value="remote">Online (daily)</option>
            <option value="favorites">My favourites</option>
            <option value="custom">My own quotes</option>
            <option value="builtin">Built-in</option>
          </select>
        </Row>
      </Group>

      <form onSubmit={add} className="mb-6 flex flex-col gap-2 rounded-xl bg-fill/60 p-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add your own quote…"
          rows={2}
          className="resize-none rounded-xl bg-fill px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-3 focus:bg-fill-2 focus:ring-2 focus:ring-accent/60"
        />
        <div className="flex gap-2">
          <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" />
          <Button type="submit" variant="primary" disabled={!text.trim()}>
            Add
          </Button>
        </div>
      </form>

      <Segmented
        className="mb-3"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'favorites', label: 'Favourites' },
          { value: 'mine', label: 'Mine' },
          { value: 'builtin', label: 'Built-in' },
        ]}
      />
      <ul className="flex flex-col gap-1">
        {list.map((q) => (
          <QuoteRow key={q.id} q={q} />
        ))}
        {quotes && !list.length && (
          <li className="py-8 text-center text-sm text-fg-2">
            {tab === 'favorites' ? 'Tap the heart on a quote to keep it here.' : 'Nothing here yet.'}
          </li>
        )}
      </ul>
    </>
  )
}

function QuoteRow({ q }: { q: QuoteItem }) {
  return (
    <li className="group flex items-start gap-3 rounded-xl px-3 py-2.5 hover:bg-fill">
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-snug text-fg">{q.text}</p>
        <p className="mt-0.5 text-xs text-fg-2">{q.author}</p>
      </div>
      <button
        aria-label={q.favorite ? 'Remove from favourites' : 'Add to favourites'}
        onClick={() => toggleQuoteFavorite(q)}
        className="grid size-7 shrink-0 place-items-center rounded-full text-fg-2 transition hover:bg-fill-2"
      >
        <Heart className={cn('size-4', q.favorite && 'fill-current text-danger')} />
      </button>
      {q.source !== 'builtin' && (
        <button
          aria-label="Delete quote"
          onClick={() => removeQuote(q.id)}
          className="grid size-7 shrink-0 place-items-center rounded-full text-fg-2 opacity-0 transition group-hover:opacity-100 hover:bg-fill-2"
        >
          <Trash2 className="size-4" />
        </button>
      )}
    </li>
  )
}
