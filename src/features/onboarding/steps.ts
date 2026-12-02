import { HOTKEYS } from '@/lib/hotkeys'

const keys = (id: (typeof HOTKEYS)[number]['id']) => HOTKEYS.find((h) => h.id === id)!

export interface TourStep {
  id: string
  /** CSS selector of the element to spotlight. Steps whose target isn't on screen are skipped. */
  target: string
  title: string
  body: string
  /** Shortcut keys to show, e.g. ['⌘', 'K']. */
  shortcut?: string[]
}

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'clock',
    target: '[data-clock]',
    title: 'Your day, at a glance',
    body: 'A calm clock and date on a fresh wallpaper every day. Fonts, size and format are all adjustable.',
  },
  {
    id: 'search',
    target: '[data-tour="search"]',
    title: 'Search or jump anywhere',
    body: 'Find your links instantly, or search the web when nothing matches.',
    shortcut: keys('search').keys,
  },
  {
    id: 'stash',
    target: '[data-tour="stash"]',
    title: 'Stash all your tabs',
    body: 'Save every open tab in one click to clear the clutter. Restore them from Settings whenever you like.',
  },
  {
    id: 'focus',
    target: '[data-tour="focus"]',
    title: 'Focus mode',
    body: 'Start a timer and distracting sites are paused until your session ends.',
    shortcut: keys('focus').alt,
  },
  {
    id: 'settings',
    target: '[data-tour="settings"]',
    title: 'Make it yours',
    body: 'Wallpapers, quotes, clock style, themes, backups and more live here.',
    shortcut: keys('settings').alt,
  },
  {
    id: 'links',
    target: '[data-tour="links"]',
    title: 'Your links',
    body: 'Keep favourite sites and folders one click away. You can import them from your bookmarks too.',
    shortcut: keys('links').alt,
  },
  {
    id: 'quote',
    target: '[data-tour="quote"]',
    title: 'A little daily inspiration',
    body: 'A new quote each day. Heart the ones you love, or shuffle for another.',
  },
  {
    id: 'screentime',
    target: '[data-tour="screentime"]',
    title: 'Screen time',
    body: 'See where your time goes. It’s tracked by site and stored only on this device.',
  },
]
