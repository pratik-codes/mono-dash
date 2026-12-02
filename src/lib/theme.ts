import { useEffect } from 'react'
import { uiScalePercent, type Prefs } from '@/db/schema'

/** Apply light/dark to <html>. `auto` follows the OS live. */
export function useTheme(theme: Prefs['theme']) {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () =>
      document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'auto' && mq.matches))
    apply()
    if (theme !== 'auto') return
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])
}

/** Interface size: one root font-size drives every rem-based dimension. */
export function useUiScale(scale: unknown) {
  const pct = uiScalePercent(scale)
  useEffect(() => {
    document.documentElement.style.fontSize = `${pct}%`
  }, [pct])
}

/** Panel/modal opacity, exposed to CSS as --panel-opacity. */
export function usePanelOpacity(opacity: number) {
  useEffect(() => {
    const v = Math.min(100, Math.max(40, opacity))
    document.documentElement.style.setProperty('--panel-opacity', `${v}%`)
  }, [opacity])
}
