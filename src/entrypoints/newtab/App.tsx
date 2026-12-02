import { Layers, Link2, Search, Settings, Timer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Toaster } from '@/components/ui/Toast'
import { usePrefs } from '@/db/hooks'
import { seedIfNeeded } from '@/db/seed'
import { ScreenTime } from '@/features/analytics/ScreenTime'
import { formatClock, useFocus, useRemaining } from '@/features/focus/client'
import { FocusPanel } from '@/features/focus/FocusPanel'
import { Greeting } from '@/features/home/Greeting'
import { Clock } from '@/features/home/Clock'
import { DockButton } from '@/features/home/Dock'
import { Quote } from '@/features/home/Quote'
import { useWallpaper } from '@/features/home/useWallpaper'
import { Wallpaper } from '@/features/home/Wallpaper'
import { Onboarding } from '@/features/onboarding/Onboarding'
import { LinksPanel } from '@/features/links/LinksPanel'
import { stashNow } from '@/features/stash/stashNow'
import { CommandPalette } from '@/features/search/CommandPalette'
import { SettingsPanel, type SettingsPage } from '@/features/settings/SettingsPanel'
import { HOTKEYS, useHotkeys } from '@/lib/hotkeys'
import { usePanelOpacity, useTheme, useUiScale } from '@/lib/theme'

type PanelId = 'links' | 'search' | 'settings' | 'focus'

const keysFor = (id: (typeof HOTKEYS)[number]['id']) => HOTKEYS.find((h) => h.id === id)!.keys

export function App() {
  const { prefs, ready } = usePrefs()
  const [panel, setPanel] = useState<PanelId | null>(null)
  const [settingsPage, setSettingsPage] = useState<SettingsPage>('preferences')
  const wallpaper = useWallpaper(prefs, ready)
  useTheme(prefs.theme)
  useUiScale(prefs.uiScale)
  usePanelOpacity(prefs.panelOpacity)

  useEffect(() => {
    seedIfNeeded().catch(console.error)
  }, [])

  // Replaying the tour from Settings: get any open panel out of the way.
  useEffect(() => {
    if (ready && !prefs.onboarded) setPanel(null)
  }, [ready, prefs.onboarded])

  const toggle = (id: PanelId) => setPanel((p) => (p === id ? null : id))
  const onboarding = ready && !prefs.onboarded
  // Shortcuts stay off while the welcome flow is up, so typing a name or tapping keys can't open panels.
  useHotkeys(onboarding ? {} : {
    search: () => setPanel('search'),
    links: () => toggle('links'),
    settings: () => toggle('settings'),
    focus: () => toggle('focus'),
  })

  const openSettings = (page: SettingsPage) => {
    setSettingsPage(page)
    setPanel('settings')
  }
  const close = (id: PanelId) => (open: boolean) => setPanel((p) => (open ? id : p === id ? null : p))

  return (
    <>
      <Wallpaper wallpaper={wallpaper} dim={prefs.dim} />

      {ready && (
        <main className="relative h-full overflow-hidden">
          {/* Hero: viewport-centred. Everything else is chrome around it. */}
          <Clock prefs={prefs} />

          <header className="absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-4 p-6">
            <div>{prefs.showGreeting && prefs.onboarded && <Greeting name={prefs.userName} />}</div>
            <div className="flex gap-2">
            <DockButton tour="search" alignEnd icon={Search} label="Search" shortcut={keysFor('search')} onClick={() => setPanel('search')} />
            <DockButton tour="stash" alignEnd icon={Layers} label="Stash all tabs" onClick={stashNow} />
            <FocusDockButton onClick={() => toggle('focus')} active={panel === 'focus'} />
            <DockButton tour="settings" alignEnd icon={Settings} label="Settings" shortcut={keysFor('settings')} onClick={() => toggle('settings')} />
            </div>
          </header>

          {/* Footer: links · quote · screen time share one baseline; the quote is truly centred. */}
          <footer className="absolute inset-x-0 bottom-0 z-30 grid grid-cols-2 items-end gap-x-4 gap-y-5 p-6 md:grid-cols-[1fr_minmax(0,34rem)_1fr]">
            <div className="row-start-2 justify-self-start md:col-start-1 md:row-start-1">
              {prefs.showLinks && (
                <DockButton
                  tour="links"
                  icon={Link2}
                  label="Links"
                  showLabel
                  tooltip="above"
                  shortcut={['L']}
                  active={panel === 'links'}
                  onClick={() => toggle('links')}
                />
              )}
            </div>
            <div className="col-span-2 row-start-1 md:col-span-1 md:col-start-2">
              {prefs.showQuote && <Quote prefs={prefs} />}
            </div>
            <div className="row-start-2 justify-self-end md:col-start-3 md:row-start-1">
              {prefs.showScreenTime && <ScreenTime />}
            </div>
          </footer>
        </main>
      )}

      <LinksPanel open={panel === 'links'} onOpenChange={close('links')} />
      <CommandPalette
        open={panel === 'search'}
        onOpenChange={close('search')}
        onAction={(a) => (a === 'settings' ? openSettings('preferences') : setPanel(a))}
      />
      <FocusPanel open={panel === 'focus'} onOpenChange={close('focus')} onConfigure={() => openSettings('focus')} />
      <SettingsPanel
        open={panel === 'settings'}
        onOpenChange={close('settings')}
        page={settingsPage}
        onPageChange={setSettingsPage}
      />
      {onboarding && <Onboarding initialName={prefs.userName} />}
      <Toaster />
    </>
  )
}

function FocusDockButton({ onClick, active }: { onClick: () => void; active: boolean }) {
  const { session } = useFocus()
  const left = useRemaining(session)
  return (
    <DockButton tour="focus" alignEnd icon={Timer} label="Focus" shortcut={['F']} onClick={onClick} active={active}>
      {session && (
        <span className="tabular">
          {session.phase === 'break' ? '☕ ' : ''}
          {formatClock(left)}
        </span>
      )}
    </DockButton>
  )
}
