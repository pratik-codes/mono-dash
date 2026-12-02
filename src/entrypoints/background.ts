import { db, kvDel, kvGet, kvSet } from '@/db/db'
import { recordSpan, recordVisit } from '@/db/analytics'
import {
  advance,
  blockedPageUrl,
  DEFAULT_FOCUS_CONFIG,
  KV_CONFIG,
  KV_SESSION,
  newSession,
  shouldBlock,
  type FocusConfig,
  type FocusMessage,
  type FocusSession,
} from '@/features/focus/core'

/**
 * MV3 service workers are killed after ~30s idle, so nothing important lives in memory:
 * the active-tab session is kept in chrome.storage.session and everything else in IndexedDB.
 */
export default defineBackground(() => {
  const ALARM_FOCUS = 'focus'
  const ALARM_TICK = 'tick'

  // Serialise async work so overlapping events can't corrupt state.
  let queue: Promise<unknown> = Promise.resolve()
  const enqueue = <T>(fn: () => Promise<T>) => {
    const next = queue.then(fn, fn)
    queue = next.catch(() => undefined)
    return next
  }

  /* ───────────────────────── Screen-time tracking ───────────────────────── */

  interface Track {
    tabId: number
    domain: string
    start: number
  }
  const TRACK = 'track'

  const getTrack = async () => ((await chrome.storage.session.get(TRACK))[TRACK] as Track | undefined) ?? null
  const setTrack = (t: Track | null) =>
    t ? chrome.storage.session.set({ [TRACK]: t }) : chrome.storage.session.remove(TRACK)

  const domainOf = (url?: string) => {
    if (!url) return null
    try {
      const u = new URL(url)
      return /^https?:$/.test(u.protocol) ? u.hostname.replace(/^www\./, '') : null
    } catch {
      return null
    }
  }

  /** Write the elapsed time; optionally keep the session running from `now`. */
  async function flush(keepGoing: boolean) {
    const t = await getTrack()
    if (!t) return
    const now = Date.now()
    await recordSpan(t.domain, t.start, now)
    await setTrack(keepGoing ? { ...t, start: now } : null)
  }

  async function switchTo(tab: chrome.tabs.Tab | undefined) {
    const domain = domainOf(tab?.url)
    const prev = await getTrack()
    if (prev && tab?.id === prev.tabId && domain === prev.domain) return
    await flush(false)
    if (tab?.id !== undefined && domain) {
      await setTrack({ tabId: tab.id, domain, start: Date.now() })
      await recordVisit(domain)
    }
  }

  /** Decide what is genuinely in the foreground right now (focused window, user not idle). */
  async function refreshActive() {
    if ((await chrome.idle.queryState(90)) !== 'active') return switchTo(undefined)
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
    if (!tab) return switchTo(undefined)
    const win = await chrome.windows.get(tab.windowId).catch(() => undefined)
    return switchTo(win?.focused ? tab : undefined)
  }

  chrome.tabs.onActivated.addListener(() => void enqueue(refreshActive))
  chrome.tabs.onUpdated.addListener((_id, info, tab) => {
    if (tab.active && (info.url || info.status === 'complete')) void enqueue(refreshActive)
  })
  chrome.tabs.onRemoved.addListener(() => void enqueue(refreshActive))
  chrome.windows.onFocusChanged.addListener(() => void enqueue(refreshActive))
  chrome.idle.setDetectionInterval(90)
  chrome.idle.onStateChanged.addListener(() => void enqueue(refreshActive))

  /* ───────────────────────────── Focus & Pomodoro ───────────────────────────── */

  const getConfig = async (): Promise<FocusConfig> => ({
    ...DEFAULT_FOCUS_CONFIG,
    ...(await kvGet<FocusConfig>(KV_CONFIG)),
  })

  /**
   * Blocking is done in webNavigation rather than declarativeNetRequest: DNR redirects need
   * host access to every site, webNavigation + tabs needs none.
   */
  async function maybeBlock(tabId: number, url: string) {
    const [session, config] = await Promise.all([kvGet<FocusSession>(KV_SESSION), getConfig()])
    if (shouldBlock(url, session ?? null, config)) await chrome.tabs.update(tabId, { url: blockedPageUrl(url) })
  }
  const onNav = (d: { tabId: number; frameId: number; url: string }) => {
    if (d.frameId === 0) void maybeBlock(d.tabId, d.url).catch(() => undefined)
  }
  chrome.webNavigation.onBeforeNavigate.addListener(onNav)
  chrome.webNavigation.onHistoryStateUpdated.addListener(onNav)

  /** Reconcile stored session -> expiry -> next alarm. Idempotent. */
  async function syncFocus() {
    const config = await getConfig()
    let session = (await kvGet<FocusSession>(KV_SESSION)) ?? null
    if (session) {
      const next = advance(session, config)
      if (next !== session) {
        session = next
        if (session) await kvSet(KV_SESSION, session)
        else await kvDel(KV_SESSION)
      }
    }
    await chrome.alarms.clear(ALARM_FOCUS)
    if (session) await chrome.alarms.create(ALARM_FOCUS, { when: session.endsAt + 250 })
  }

  chrome.runtime.onMessage.addListener((msg: FocusMessage, _sender, sendResponse) => {
    if (!msg || typeof msg !== 'object' || !('type' in msg)) return
    if (!msg.type.startsWith('focus:')) return
    void enqueue(async () => {
      const config = await getConfig()
      if (msg.type === 'focus:start') {
        await kvSet(KV_SESSION, newSession(msg.kind, config, msg.minutes))
      } else if (msg.type === 'focus:stop') {
        await kvDel(KV_SESSION)
      }
      await syncFocus()
    }).then(() => sendResponse({ ok: true }))
    return true
  })

  /* ─────────────────────────────── Lifecycle ─────────────────────────────── */

  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === ALARM_FOCUS) void enqueue(syncFocus)
    if (alarm.name === ALARM_TICK) {
      // Flush every minute so a killed worker or crash loses at most ~60s of data.
      void enqueue(async () => {
        await flush(true)
        await refreshActive()
      })
    }
  })

  const boot = () =>
    enqueue(async () => {
      await chrome.alarms.create(ALARM_TICK, { periodInMinutes: 1 })
      await syncFocus()
      await refreshActive()
    })

  chrome.runtime.onInstalled.addListener(() => void boot())
  chrome.runtime.onStartup.addListener(() => void boot())

  // Make sure IndexedDB is open early (surfaces upgrade errors in the worker console).
  void db.open().catch(console.error)
})
