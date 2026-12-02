import { useEffect, useRef } from 'react'

export interface Hotkey {
  id: 'search' | 'links' | 'settings' | 'focus' | 'close'
  label: string
  description: string
  /** Display tokens, e.g. ['⌘', 'K']. */
  keys: string[]
  /** Single-key alternative, only active while not typing. */
  alt?: string[]
}

const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
export const MOD = isMac ? '⌘' : 'Ctrl'

export const HOTKEYS: Hotkey[] = [
  { id: 'search', label: 'Search', description: 'Search links or the web', keys: [MOD, 'K'], alt: ['/'] },
  { id: 'links', label: 'Links', description: 'Open your links and folders', keys: [MOD, 'J'], alt: ['L'] },
  { id: 'settings', label: 'Settings', description: 'Open preferences', keys: [MOD, ','], alt: ['S'] },
  { id: 'focus', label: 'Focus mode', description: 'Open the focus timer', keys: [MOD, '⇧', 'F'], alt: ['F'] },
  { id: 'close', label: 'Close', description: 'Dismiss any open panel', keys: ['Esc'] },
]

type Handlers = Partial<Record<Hotkey['id'], () => void>>

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))

/**
 * Global shortcuts. Chrome and macOS reserve many ⌘ combos (⌘H, ⌘M, ⌘L…), so the modifier
 * set is limited to ones that reach a new-tab page, plus single keys that work while idle.
 */
export function useHotkeys(handlers: Handlers) {
  const ref = useRef(handlers)
  ref.current = handlers

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const h = ref.current
      const run = (fn?: () => void) => {
        if (!fn) return
        e.preventDefault()
        fn()
      }
      if (e.key === 'Escape') return h.close?.()
      const key = e.key.toLowerCase()
      const mod = isMac ? e.metaKey : e.ctrlKey
      if (mod && !e.altKey) {
        if (key === 'k' || (key === 'p' && !e.shiftKey)) return run(h.search)
        if (key === 'j') return run(h.links)
        if (key === ',') return run(h.settings)
        if (key === 'f' && e.shiftKey) return run(h.focus)
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      if (e.key === '/') return run(h.search)
      if (key === 'l') return run(h.links)
      if (key === 's') return run(h.settings)
      if (key === 'f') return run(h.focus)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
