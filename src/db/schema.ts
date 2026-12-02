export type LinkKind = 'link' | 'folder'

export const ROOT = 'root'

export interface LinkItem {
  id: string
  /** `ROOT` for top-level items (IndexedDB cannot index null). */
  parentId: string
  kind: LinkKind
  title: string
  /** Normalised absolute URL (links only). */
  url?: string
  order: number
  createdAt: number
}

export interface PrefRow {
  key: string
  value: unknown
}

export interface BackgroundItem {
  id: string
  kind: 'upload' | 'remote'
  /** Uploaded (resized) image, or a cached copy of a remote one. */
  blob?: Blob
  /** Small preview for grids. */
  thumb?: Blob
  /** Remote source URL (re-fetchable). */
  url?: string
  credit?: string
  /** 0 | 1 so it can be indexed. */
  favorite: 0 | 1
  createdAt: number
}

export interface QuoteItem {
  id: string
  text: string
  author: string
  source: 'builtin' | 'custom' | 'remote'
  favorite: 0 | 1
  createdAt: number
}

export interface DayStat {
  domain: string
  /** Local date, YYYY-MM-DD. */
  day: string
  totalMs: number
  visits: number
  lastVisited: number
}

export interface KvRow {
  key: string
  value: unknown
}

export type ClockFont = 'system' | 'rounded' | 'serif' | 'mono' | 'classic'

export interface Prefs {
  // Profile & onboarding
  userName: string
  /** False until the welcome flow (name + tour) has been completed or skipped. */
  onboarded: boolean
  showGreeting: boolean
  // Home elements
  showClock: boolean
  showSeconds: boolean
  clock24h: boolean
  showDate: boolean
  showLinks: boolean
  showQuote: boolean
  showScreenTime: boolean
  // Clock & date typography (percent / weight / hundredths of an em)
  clockFont: ClockFont
  clockWeight: number
  clockSize: number
  clockSpacing: number
  dateSize: number
  dateWeight: number
  dateSpacing: number
  dateUppercase: boolean
  dateFormat: 'long' | 'short' | 'numeric'
  datePosition: 'above' | 'below'
  clockShadow: boolean
  // Appearance
  theme: 'auto' | 'light' | 'dark'
  /** Interface size: scales the root font size, so every rem-based dimension follows. */
  uiScale: number // percent of the 16px root, 60-120
  /** Opacity of panels and modals, percent. 100 = fully opaque. */
  panelOpacity: number
  dim: number // 0-60 (% black overlay on the wallpaper)
  // Background
  backgroundMode: 'daily' | 'pinned' | 'gradient'
  pinnedBackgroundId: string | null
  backgroundProvider: 'picsum' | 'unsplash'
  unsplashKey: string
  unsplashQuery: string
  // Quotes
  quoteSource: 'remote' | 'favorites' | 'custom' | 'builtin'
  // Links & search
  searchEngine: 'google' | 'duckduckgo' | 'bing' | 'brave'
  openLinksInNewTab: boolean
}

export const DEFAULT_PREFS: Prefs = {
  userName: '',
  onboarded: false,
  showGreeting: true,
  showClock: true,
  showSeconds: false,
  clock24h: false,
  showDate: true,
  showLinks: true,
  showQuote: true,
  showScreenTime: true,
  clockFont: 'system',
  clockWeight: 200,
  clockSize: 100,
  clockSpacing: -4.5,
  dateSize: 100,
  dateWeight: 500,
  dateSpacing: 0,
  dateUppercase: false,
  dateFormat: 'long',
  datePosition: 'above',
  clockShadow: true,
  theme: 'auto',
  uiScale: 80,
  panelOpacity: 100,
  dim: 18,
  backgroundMode: 'daily',
  pinnedBackgroundId: null,
  backgroundProvider: 'picsum',
  unsplashKey: '',
  unsplashQuery: 'landscape nature',
  quoteSource: 'remote',
  searchEngine: 'google',
  openLinksInNewTab: true,
}

export const SEARCH_ENGINES: Record<Prefs['searchEngine'], { name: string; url: string }> = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  brave: { name: 'Brave', url: 'https://search.brave.com/search?q=' },
}

/** Old builds stored 'compact' | 'default' | 'large'. */
export function uiScalePercent(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.min(120, Math.max(60, v))
  return v === 'compact' ? 70 : v === 'large' ? 92 : 80
}

/** System font stacks only: nothing to download, instant first paint. */
export const CLOCK_FONTS: Record<ClockFont, { label: string; stack: string }> = {
  system: { label: 'SF', stack: "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', 'Helvetica Neue', system-ui, sans-serif" },
  rounded: { label: 'Rounded', stack: "ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif" },
  serif: { label: 'Serif', stack: "ui-serif, 'New York', 'Iowan Old Style', Georgia, serif" },
  mono: { label: 'Mono', stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
  classic: { label: 'Classic', stack: "'Avenir Next', Avenir, 'Helvetica Neue', Helvetica, Arial, sans-serif" },
}

export interface StashTab {
  url: string
  title: string
  pinned: boolean
}

/** A saved set of tabs ("tab stash"). */
export interface Stash {
  id: string
  createdAt: number
  tabs: StashTab[]
}
