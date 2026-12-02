import { db } from './db'
import type { DayStat } from './schema'

export const dayKey = (d: Date | number = new Date()) => {
  const date = new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function lastDays(n: number) {
  const out: string[] = []
  const now = new Date()
  for (let i = 0; i < n; i++) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    out.push(dayKey(d))
  }
  return out // newest first
}

const MIN_MS = 1000

async function bump(domain: string, day: string, ms: number, at: number, visits: number) {
  await db.transaction('rw', db.analytics, async () => {
    const existing = await db.analytics.get([domain, day])
    await db.analytics.put({
      domain,
      day,
      totalMs: (existing?.totalMs ?? 0) + ms,
      visits: (existing?.visits ?? 0) + visits,
      lastVisited: at,
    })
  })
}

/** Count one visit (a new foreground session on this domain). */
export function recordVisit(domain: string, at = Date.now()) {
  return bump(domain, dayKey(at), 0, at, 1)
}

/** Attribute a time span to a domain, splitting at local midnight. */
export async function recordSpan(domain: string, start: number, end: number) {
  if (!domain || end - start < MIN_MS) return
  const startDay = dayKey(start)
  const endDay = dayKey(end)
  if (startDay === endDay) return bump(domain, startDay, end - start, end, 0)
  const midnight = new Date(end)
  midnight.setHours(0, 0, 0, 0)
  await bump(domain, startDay, midnight.getTime() - start, midnight.getTime(), 0)
  await bump(domain, endDay, end - midnight.getTime(), end, 0)
}

export type Range = 'today' | 'week' | 'all'

export interface SiteTotal {
  domain: string
  totalMs: number
  visits: number
}

export function rangeRows(rows: DayStat[], range: Range) {
  if (range === 'all') return rows
  const days = new Set(range === 'today' ? [dayKey()] : lastDays(7))
  return rows.filter((r) => days.has(r.day))
}

export function topSites(rows: DayStat[], range: Range, limit = 10): SiteTotal[] {
  const map = new Map<string, SiteTotal>()
  for (const r of rangeRows(rows, range)) {
    const t = map.get(r.domain) ?? { domain: r.domain, totalMs: 0, visits: 0 }
    t.totalMs += r.totalMs
    t.visits += r.visits
    map.set(r.domain, t)
  }
  return [...map.values()].sort((a, b) => b.totalMs - a.totalMs).slice(0, limit)
}

export function totalMs(rows: DayStat[], range: Range) {
  return rangeRows(rows, range).reduce((s, r) => s + r.totalMs, 0)
}

/** Oldest-first totals for the last 7 days (for the sparkline). */
export function weekSeries(rows: DayStat[]) {
  const byDay = new Map<string, number>()
  for (const r of rows) byDay.set(r.day, (byDay.get(r.day) ?? 0) + r.totalMs)
  return lastDays(7)
    .reverse()
    .map((day) => ({ day, ms: byDay.get(day) ?? 0 }))
}

export function formatDuration(ms: number) {
  const s = Math.floor(ms / 1000)
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  return `${h}h ${m % 60}m`
}

export async function clearAnalytics() {
  await db.analytics.clear()
}
