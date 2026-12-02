import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Group, Row } from '@/components/ui/Group'
import { Segmented } from '@/components/ui/Segmented'
import { Slider } from '@/components/ui/Slider'
import { Switch } from '@/components/ui/Switch'
import { usePrefs } from '@/db/hooks'
import { CLOCK_FONTS, DEFAULT_PREFS, type ClockFont, type Prefs } from '@/db/schema'
import { setPref } from '@/db/prefs'
import { ClockFace, useNow, type FaceSizes } from '@/features/home/Clock'

const PREVIEW: FaceSizes = { time: '3.25rem', date: '1rem', dateOnly: '1.75rem' }

const TYPOGRAPHY_KEYS = [
  'clockFont', 'clockWeight', 'clockSize', 'clockSpacing', 'dateSize', 'dateWeight',
  'dateSpacing', 'dateUppercase', 'dateFormat', 'datePosition', 'clockShadow',
] as const

export function ClockPage() {
  const { prefs, set } = usePrefs()
  const now = useNow(prefs.showSeconds ? 1000 : 1000 * 60)

  const num = (
    key: 'clockWeight' | 'clockSize' | 'clockSpacing' | 'dateSize' | 'dateWeight' | 'dateSpacing',
    label: string,
    min: number,
    max: number,
    step: number,
    unit = '',
  ) => (
    <Row label={label}>
      <Slider label={label} min={min} max={max} step={step} value={prefs[key]} unit={unit} onChange={(v) => set(key, v)} />
    </Row>
  )
  const toggle = (key: 'clock24h' | 'showSeconds' | 'dateUppercase' | 'clockShadow', label: string, hint?: string) => (
    <Row label={label} hint={hint}>
      <Switch checked={prefs[key]} onCheckedChange={(v) => set(key, v)} aria-label={label} />
    </Row>
  )

  return (
    <>
      {/* Always-dark stage, like the wallpaper the clock really sits on. */}
      <div className="sticky top-0 z-10 -mt-1 mb-6 grid h-40 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-zinc-800 to-zinc-950 shadow-lg select-none">
        <ClockFace prefs={prefs} now={now} sizes={PREVIEW} />
      </div>

      <Group title="Time">
        {toggle('clock24h', '24-hour time')}
        {toggle('showSeconds', 'Show seconds')}
        {num('clockSize', 'Size', 50, 200, 5, '%')}
        {num('clockWeight', 'Weight', 100, 800, 50)}
        {num('clockSpacing', 'Letter spacing', -10, 10, 0.5)}
      </Group>

      <Group title="Date">
        <Row label="Format">
          <Segmented
            value={prefs.dateFormat}
            onChange={(v) => set('dateFormat', v)}
            options={[
              { value: 'long', label: 'Long' },
              { value: 'short', label: 'Short' },
              { value: 'numeric', label: '12/3' },
            ]}
          />
        </Row>
        <Row label="Position">
          <Segmented
            value={prefs.datePosition}
            onChange={(v) => set('datePosition', v)}
            options={[
              { value: 'above', label: 'Above' },
              { value: 'below', label: 'Below' },
            ]}
          />
        </Row>
        {toggle('dateUppercase', 'Uppercase')}
        {num('dateSize', 'Size', 50, 250, 5, '%')}
        {num('dateWeight', 'Weight', 100, 800, 50)}
        {num('dateSpacing', 'Letter spacing', -5, 30, 0.5)}
      </Group>

      <Group title="Style">
        <Row label="Typeface" hint="System fonts only, so nothing loads and it never flashes.">
          <select
            value={prefs.clockFont}
            onChange={(e) => set('clockFont', e.target.value as ClockFont)}
            className="h-8 rounded-lg bg-fill px-2.5 text-sm text-fg outline-none focus:ring-2 focus:ring-accent/60"
          >
            {(Object.keys(CLOCK_FONTS) as ClockFont[]).map((f) => (
              <option key={f} value={f}>
                {CLOCK_FONTS[f].label}
              </option>
            ))}
          </select>
        </Row>
        {toggle('clockShadow', 'Soft shadow', 'Keeps the text readable on bright wallpapers.')}
        <Row label="Reset typography" hint="Restores size, weight, spacing and style.">
          <Button
            size="sm"
            onClick={() => TYPOGRAPHY_KEYS.forEach((k) => setPref(k, DEFAULT_PREFS[k] as Prefs[typeof k]))}
          >
            <RotateCcw className="size-3.5" /> Reset
          </Button>
        </Row>
      </Group>
    </>
  )
}
