import { AnimatePresence, motion } from 'motion/react'
import { BarChart3, Clock as ClockIcon, Image, Layers, Info, Keyboard, Quote, SlidersHorizontal, Timer } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { Panel } from '@/components/ui/Panel'
import { cn } from '@/lib/cn'
import { AnalyticsPage } from '@/features/analytics/ScreenTime'
import { About } from './pages/About'
import { ClockPage } from './pages/ClockPage'
import { BackgroundPage } from './pages/Background'
import { FocusPage } from './pages/FocusPage'
import { Keymaps } from './pages/Keymaps'
import { Preferences } from './pages/Preferences'
import { QuotesPage } from './pages/Quotes'
import { StashPage } from './pages/StashPage'

export type SettingsPage = 'preferences' | 'clock' | 'background' | 'quotes' | 'analytics' | 'focus' | 'stash' | 'keymaps' | 'about'

const NAV: Array<{ id: SettingsPage; label: string; icon: ComponentType<{ className?: string }>; Page: ComponentType }> = [
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal, Page: Preferences },
  { id: 'clock', label: 'Clock & date', icon: ClockIcon, Page: ClockPage },
  { id: 'background', label: 'Background', icon: Image, Page: BackgroundPage },
  { id: 'quotes', label: 'Quotes', icon: Quote, Page: QuotesPage },
  { id: 'analytics', label: 'Screen time', icon: BarChart3, Page: AnalyticsPage },
  { id: 'focus', label: 'Focus', icon: Timer, Page: FocusPage },
  { id: 'stash', label: 'Tab stash', icon: Layers, Page: StashPage },
  { id: 'keymaps', label: 'Shortcuts', icon: Keyboard, Page: Keymaps },
  { id: 'about', label: 'About', icon: Info, Page: About },
]

/** macOS System Settings–style window: sidebar + grouped content. */
export function SettingsPanel({
  open,
  onOpenChange,
  page,
  onPageChange,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  page: SettingsPage
  onPageChange: (p: SettingsPage) => void
}) {
  const [direction, setDirection] = useState(1)
  const current = NAV.find((n) => n.id === page) ?? NAV[0]!

  // Keep arrow-key navigation inside the sidebar.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (!(e.target instanceof HTMLElement) || !e.target.closest('[data-settings-nav]')) return
      const i = NAV.findIndex((n) => n.id === page)
      if (e.key === 'ArrowDown') go(NAV[Math.min(NAV.length - 1, i + 1)]!.id)
      if (e.key === 'ArrowUp') go(NAV[Math.max(0, i - 1)]!.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, page])

  function go(id: SettingsPage) {
    setDirection(NAV.findIndex((n) => n.id === id) >= NAV.findIndex((n) => n.id === page) ? 1 : -1)
    onPageChange(id)
  }

  return (
    <Panel
      open={open}
      onOpenChange={onOpenChange}
      title="Settings"
      material="solid"
      onOpenAutoFocus={(e) => e.preventDefault()}
      className="flex h-[min(40rem,88vh)] w-[min(56.25rem,100%)] overflow-hidden"
    >
      <nav data-settings-nav className="flex w-[13.75rem] shrink-0 flex-col gap-0.5 border-r border-sep bg-fill/40 p-3">
        <div className="px-2.5 pt-1 pb-3 text-xs font-semibold tracking-wide text-fg-3 uppercase">Settings</div>
        {NAV.map((n) => (
          <button
            key={n.id}
            onClick={() => go(n.id)}
            aria-current={n.id === page}
            className={cn(
              'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium transition-colors',
              n.id === page ? 'bg-fill-2 text-fg' : 'text-fg-2 hover:bg-fill hover:text-fg',
            )}
          >
            <n.icon className={cn('size-4', n.id === page && 'text-accent')} />
            {n.label}
          </button>
        ))}
      </nav>
      <div className="relative min-w-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={current.id}
            custom={direction}
            initial={{ opacity: 0, y: direction * 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: direction * -10 }}
            transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
            className="absolute inset-0 overflow-y-auto px-8 py-7"
          >
            <h1 className="mb-6 text-page font-semibold tracking-tight">{current.label}</h1>
            <current.Page />
          </motion.div>
        </AnimatePresence>
      </div>
    </Panel>
  )
}
