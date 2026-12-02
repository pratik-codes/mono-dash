/** Focus / Pomodoro model shared by the UI, the service worker and the blocked page. */

export type FocusKind = 'focus' | 'pomodoro'

export interface FocusConfig {
  listMode: 'deny' | 'allow'
  blocked: string[]
  allowed: string[]
  focusMinutes: number
  pomodoroWorkMinutes: number
  pomodoroBreakMinutes: number
}

export interface FocusSession {
  kind: FocusKind
  phase: 'work' | 'break'
  startedAt: number
  endsAt: number
  cycle: number
}

export const DEFAULT_FOCUS_CONFIG: FocusConfig = {
  listMode: 'deny',
  blocked: ['x.com', 'youtube.com', 'reddit.com', 'instagram.com'],
  allowed: ['github.com', 'google.com'],
  focusMinutes: 25,
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
}

export const KV_CONFIG = 'focus-config'
export const KV_SESSION = 'focus-session'

export type FocusMessage =
  | { type: 'focus:start'; kind: FocusKind; minutes?: number }
  | { type: 'focus:stop' }
  | { type: 'focus:sync' }

export function minutesFor(kind: FocusKind, phase: FocusSession['phase'], c: FocusConfig) {
  if (kind === 'focus') return c.focusMinutes
  return phase === 'work' ? c.pomodoroWorkMinutes : c.pomodoroBreakMinutes
}

export function newSession(kind: FocusKind, c: FocusConfig, minutes?: number, now = Date.now()): FocusSession {
  const m = minutes ?? minutesFor(kind, 'work', c)
  return { kind, phase: 'work', startedAt: now, endsAt: now + m * 60_000, cycle: 1 }
}

/** Move an expired session forward. Focus ends; Pomodoro alternates work and break. */
export function advance(s: FocusSession, c: FocusConfig, now = Date.now()): FocusSession | null {
  let cur: FocusSession | null = s
  while (cur && now >= cur.endsAt) {
    if (cur.kind === 'focus') return null
    const phase: FocusSession['phase'] = cur.phase === 'work' ? 'break' : 'work'
    const minutes = Math.max(1, minutesFor('pomodoro', phase, c))
    cur = {
      ...cur,
      phase,
      cycle: phase === 'work' ? cur.cycle + 1 : cur.cycle,
      startedAt: cur.endsAt,
      endsAt: cur.endsAt + minutes * 60_000,
    }
  }
  return cur
}

export function isBlocking(s: FocusSession | null) {
  return !!s && s.phase === 'work'
}

export function cleanDomain(raw: string): string | null {
  const v = raw.trim().toLowerCase()
  if (!v) return null
  try {
    const host = new URL(/^[a-z]+:\/\//.test(v) ? v : `https://${v}`).hostname.replace(/^www\./, '')
    return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(host) ? host : null
  } catch {
    return null
  }
}

const hostMatches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)

/** Should this top-level navigation be stopped by the current session? */
export function shouldBlock(url: string, session: FocusSession | null, c: FocusConfig, now = Date.now()) {
  if (!isBlocking(session) || now >= session!.endsAt) return false
  let host: string
  try {
    const u = new URL(url)
    if (!/^https?:$/.test(u.protocol)) return false
    host = u.hostname.replace(/^www\./, '')
  } catch {
    return false
  }
  return c.listMode === 'deny'
    ? c.blocked.some((d) => hostMatches(host, d))
    : !c.allowed.some((d) => hostMatches(host, d))
}

export const blockedPageUrl = (original: string) =>
  `${chrome.runtime.getURL('/blocked.html')}?url=${encodeURIComponent(original)}`
