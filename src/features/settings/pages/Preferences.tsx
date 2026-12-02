import { Download, Play, RotateCcw, Upload } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Group, Row } from '@/components/ui/Group'
import { Segmented } from '@/components/ui/Segmented'
import { Slider } from '@/components/ui/Slider'
import { Switch } from '@/components/ui/Switch'
import { toast } from '@/components/ui/Toast'
import { exportAll, importAll, resetAll } from '@/db/export-import'
import { usePrefs } from '@/db/hooks'
import { SEARCH_ENGINES, uiScalePercent, type Prefs } from '@/db/schema'

type BoolKey = {
  [K in keyof Prefs]: Prefs[K] extends boolean ? K : never
}[keyof Prefs]

export function Preferences() {
  const { prefs, set } = usePrefs()
  const fileRef = useRef<HTMLInputElement>(null)

  const toggle = (key: BoolKey, label: string, hint?: string) => (
    <Row label={label} hint={hint}>
      <Switch checked={prefs[key]} onCheckedChange={(v) => set(key, v)} aria-label={label} />
    </Row>
  )

  async function onExport() {
    const blob = await exportAll()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `mono-dash-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  async function onImport(file: File) {
    try {
      await importAll(file)
      toast('Backup restored')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Import failed')
    }
  }

  return (
    <>
      <Group title="Profile">
        <Row label="Your name" hint="Used for the greeting on your home screen.">
          <Input
            value={prefs.userName}
            onChange={(e) => set('userName', e.target.value.slice(0, 40))}
            placeholder="Name"
            aria-label="Your name"
            className="h-8 w-40"
          />
        </Row>
        {toggle('showGreeting', 'Greeting', 'Show “Good morning, name” in the top-left.')}
        <Row label="Welcome tour" hint="Replay the quick walkthrough of mono-dash.">
          <Button size="sm" onClick={() => set('onboarded', false)}>
            <Play className="size-3.5" /> Replay
          </Button>
        </Row>
      </Group>

      <Group title="Home screen">
        {toggle('showClock', 'Clock')}
        {toggle('showDate', 'Date')}
        {toggle('showLinks', 'Links button')}
        {toggle('showQuote', 'Quote')}
        {toggle('showScreenTime', 'Screen time')}
      </Group>

      <Group title="Appearance" footer="Applies to panels and menus. The home screen always sits on your wallpaper.">
        <Row label="Theme">
          <Segmented
            value={prefs.theme}
            onChange={(v) => set('theme', v)}
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </Row>
        <Row label="Interface size" hint="Scales text, spacing and panels.">
          <Slider label="Interface size" min={60} max={120} step={5} value={uiScalePercent(prefs.uiScale)} unit="%" onChange={(v) => set('uiScale', v)} />
        </Row>
        <Row label="Panel opacity" hint="100% is fully opaque. Lower it to let the wallpaper show through.">
          <Slider label="Panel opacity" min={40} max={100} step={5} value={prefs.panelOpacity} unit="%" onChange={(v) => set('panelOpacity', v)} />
        </Row>
      </Group>

      <Group title="Links & search">
        {toggle('openLinksInNewTab', 'Open links in a new tab', 'Hold ⌘ / Ctrl to force a new tab either way.')}
        <Row label="Search engine" hint="Used by the search palette when nothing matches your links.">
          <select
            value={prefs.searchEngine}
            onChange={(e) => set('searchEngine', e.target.value as Prefs['searchEngine'])}
            className="h-8 rounded-lg bg-fill px-2.5 text-sm text-fg outline-none focus:ring-2 focus:ring-accent/60"
          >
            {Object.entries(SEARCH_ENGINES).map(([id, e]) => (
              <option key={id} value={id}>
                {e.name}
              </option>
            ))}
          </select>
        </Row>
      </Group>

      <Group
        title="Your data"
        footer="Everything lives in this browser’s IndexedDB — nothing is sent anywhere. Back up regularly."
      >
        <Row label="Export backup" hint="Links, folders, quotes, wallpapers, screen time and preferences.">
          <Button size="sm" onClick={onExport}>
            <Download className="size-3.5" /> Export
          </Button>
        </Row>
        <Row label="Restore backup" hint="Replaces everything currently stored.">
          <Button size="sm" onClick={() => fileRef.current?.click()}>
            <Upload className="size-3.5" /> Import
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onImport(f)
              e.target.value = ''
            }}
          />
        </Row>
        <Row label="Reset everything" hint="Deletes all data and starts fresh.">
          <Button
            size="sm"
            variant="danger"
            onClick={() => confirm('Delete all mono-dash data? This can’t be undone.') && resetAll()}
          >
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        </Row>
      </Group>
    </>
  )
}
