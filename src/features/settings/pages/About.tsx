import { Group, Row } from '@/components/ui/Group'
import { Logo } from '@/components/ui/Logo'

export function About() {
  const { version } = chrome.runtime.getManifest()
  return (
    <>
      <div className="mb-8 flex items-center gap-4">
        <Logo className="size-16" />
        <div>
          <div className="text-xl font-semibold tracking-tight">mono-dash</div>
          <div className="text-sm text-fg-2">Version {version}</div>
        </div>
      </div>
      <Group title="Privacy">
        <Row label="Local-first" hint="Links, quotes, wallpapers, screen time and settings are stored in IndexedDB on this device." />
        <Row label="Network" hint="Only the daily wallpaper and quote are fetched (Picsum / Unsplash and ZenQuotes), never your data." />
        <Row label="Screen time" hint="Tracked as domain + seconds, stored locally. Pages and URLs are never recorded." />
      </Group>
      <p className="px-3 text-xs text-fg-2">
        Inspirational quotes provided by{' '}
        <a href="https://zenquotes.io/" target="_blank" rel="noreferrer" className="text-accent hover:underline">
          ZenQuotes API
        </a>
        .
      </p>
    </>
  )
}
