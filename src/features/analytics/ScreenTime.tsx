import { useLiveQuery } from 'dexie-react-hooks'
import { AnimatePresence, motion } from 'motion/react'
import { BarChart3, ChevronUp, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Segmented } from '@/components/ui/Segmented'
import { db } from '@/db/db'
import {
  clearAnalytics,
  formatDuration,
  topSites,
  totalMs,
  weekSeries,
  type Range,
} from '@/db/analytics'
import type { DayStat } from '@/db/schema'
import { toast } from '@/components/ui/Toast'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { faviconUrl } from '@/lib/favicon'

function useStats() {
  return useLiveQuery(() => db.analytics.toArray(), [])
}

/** Bottom-right chip on the home page; expands into a card. */
export function ScreenTime() {
  const rows = useStats()
  const [open, setOpen] = useState(false)
  const today = rows ? formatDuration(totalMs(rows, 'today')) : '—'

  return (
    <div className="relative h-10 w-0">
      <AnimatePresence mode="wait" initial={false}>
        {open ? (
          <motion.div
            key="card"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ type: 'spring', stiffness: 440, damping: 34 }}
            style={{ transformOrigin: 'bottom right' }}
            className="glass absolute right-0 bottom-0 w-[20rem] rounded-3xl p-4"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-footnote font-semibold">Screen time</h2>
              <button
                aria-label="Close"
                onClick={() => setOpen(false)}
                className="grid size-6 place-items-center rounded-full bg-fill text-fg-2 transition hover:bg-fill-2"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <AnalyticsView rows={rows} limit={5} />
          </motion.div>
        ) : (
          <motion.button
            key="pill"
            data-tour="screentime"
            onClick={() => setOpen(true)}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            whileTap={{ scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 440, damping: 30 }}
            className="glass-chip absolute right-0 bottom-0 flex h-10 items-center gap-2 rounded-full px-4 text-footnote font-medium whitespace-nowrap hover:bg-black/40"
          >
            <BarChart3 className="size-[1.125rem]" />
            <span>Screen time</span>
            <span className="tabular opacity-70">{today}</span>
            <ChevronUp className="size-3.5 opacity-50" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Totals, 7-day bars and top sites. Shared by the home card and the settings page. */
export function AnalyticsView({ rows, limit = 8 }: { rows: DayStat[] | undefined; limit?: number }) {
  const [range, setRange] = useState<Range>('today')
  const data = rows ?? []
  const sites = useMemo(() => topSites(data, range, limit), [data, range, limit])
  const total = totalMs(data, range)
  const max = Math.max(...sites.map((s) => s.totalMs), 1)
  const week = useMemo(() => weekSeries(data), [data])
  const weekMax = Math.max(...week.map((w) => w.ms), 1)

  return (
    <div>
      <Segmented
        className="w-full [&>button]:flex-1"
        value={range}
        onChange={setRange}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'week', label: '7 days' },
          { value: 'all', label: 'All time' },
        ]}
      />
      <div className="mt-4 flex items-end justify-between gap-4">
        <div>
          <div className="tabular text-4xl leading-none font-semibold tracking-tight">
            {rows ? formatDuration(total) : '—'}
          </div>
          <div className="mt-1.5 text-xs text-fg-2">
            {sites.length} {sites.length === 1 ? 'site' : 'sites'}
          </div>
        </div>
        <div className="flex h-12 items-end gap-1" aria-label="Last 7 days">
          {week.map((w, i) => (
            <div key={w.day} title={`${w.day}: ${formatDuration(w.ms)}`} className="flex h-full w-2.5 items-end">
              <motion.div
                initial={{ height: 0 }}
                animate={{ height: `${Math.max(6, (w.ms / weekMax) * 100)}%` }}
                transition={{ delay: i * 0.03, type: 'spring', stiffness: 300, damping: 26 }}
                className={cn('w-full rounded-full', i === week.length - 1 ? 'bg-accent' : 'bg-fill-2')}
              />
            </div>
          ))}
        </div>
      </div>

      <ul className="mt-4 flex flex-col gap-3">
        {sites.map((s, i) => (
          <motion.li
            key={s.domain}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.04 }}
          >
            <div className="flex items-center gap-2.5">
              <img src={faviconUrl(`https://${s.domain}`, 32)} alt="" className="size-4 rounded-md" />
              <span className="min-w-0 flex-1 truncate text-footnote font-medium" title={s.domain}>
                {s.domain}
              </span>
              <span className="tabular text-xs text-fg-2">{formatDuration(s.totalMs)}</span>
            </div>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-fill">
              <motion.div
                className="h-full rounded-full bg-accent"
                initial={{ width: 0 }}
                animate={{ width: `${(s.totalMs / max) * 100}%` }}
                transition={{ type: 'spring', stiffness: 200, damping: 26, delay: i * 0.04 }}
              />
            </div>
          </motion.li>
        ))}
        {rows && !sites.length && (
          <li className="py-4 text-center text-xs text-fg-2">No activity yet. Browse a bit and check back.</li>
        )}
      </ul>
    </div>
  )
}

/** Settings page. */
export function AnalyticsPage() {
  const rows = useStats()
  return (
    <div>
      <AnalyticsView rows={rows} limit={12} />
      <div className="mt-8 flex justify-end">
        <Button
          variant="danger"
          size="sm"
          onClick={async () => {
            if (confirm('Delete all screen-time data? This can’t be undone.')) {
              await clearAnalytics()
              toast('Screen-time data cleared')
            }
          }}
        >
          Clear data
        </Button>
      </div>
    </div>
  )
}
