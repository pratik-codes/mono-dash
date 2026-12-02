import { Coffee, Minus, Plus, X } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Segmented'
import { toast } from '@/components/ui/Toast'
import { cn } from '@/lib/cn'
import { formatClock, saveFocusConfig, startFocus, stopFocus, useFocus, useRemaining } from './client'
import { cleanDomain, type FocusConfig, type FocusKind, type FocusSession } from './core'

const PRESETS = [15, 25, 45, 60]

/** Progress ring + controls. Used by the quick panel and the settings page. */
export function FocusTimer() {
  const { config, session } = useFocus()
  const [kind, setKind] = useState<FocusKind>('focus')
  const left = useRemaining(session)
  const update = (patch: Partial<FocusConfig>) => saveFocusConfig({ ...config, ...patch })

  if (session) return <ActiveTimer session={session} left={left} />

  const minutes = kind === 'focus' ? config.focusMinutes : config.pomodoroWorkMinutes
  return (
    <div className="flex flex-col items-center gap-6">
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: 'focus', label: 'Focus' },
          { value: 'pomodoro', label: 'Pomodoro' },
        ]}
      />

      <Ring progress={0}>
        <div className="tabular text-[2.75rem] leading-none font-extralight tracking-tight">{formatClock(minutes * 60_000)}</div>
        <div className="mt-2 text-xs font-medium text-fg-2">{kind === 'focus' ? 'One session' : 'Work, then break'}</div>
      </Ring>

      {kind === 'focus' ? (
        <div className="flex gap-2">
          {PRESETS.map((m) => (
            <button
              key={m}
              onClick={() => update({ focusMinutes: m })}
              aria-pressed={config.focusMinutes === m}
              className={cn(
                'h-8 min-w-12 rounded-full px-3 text-footnote font-medium transition',
                config.focusMinutes === m ? 'bg-fg text-[var(--surface-solid)]' : 'bg-fill text-fg hover:bg-fill-2',
              )}
            >
              {m}m
            </button>
          ))}
        </div>
      ) : (
        <div className="flex gap-3">
          <Stepper
            label="Work"
            value={config.pomodoroWorkMinutes}
            step={5}
            min={5}
            max={90}
            onChange={(n) => update({ pomodoroWorkMinutes: n })}
          />
          <Stepper
            label="Break"
            value={config.pomodoroBreakMinutes}
            step={1}
            min={1}
            max={30}
            onChange={(n) => update({ pomodoroBreakMinutes: n })}
          />
        </div>
      )}

      <Button
        variant="primary"
        className="h-11 w-full rounded-full text-base"
        onClick={() => {
          startFocus(kind)
          toast(kind === 'focus' ? 'Focus session started' : 'Pomodoro started')
        }}
      >
        Start {kind === 'focus' ? 'focusing' : 'Pomodoro'}
      </Button>
    </div>
  )
}

function Ring({ progress, tone = 'accent', children }: { progress: number; tone?: 'accent' | 'success'; children: ReactNode }) {
  const r = 92
  const c = 2 * Math.PI * r
  return (
    <div className="relative grid size-52 place-items-center">
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="100" cy="100" r={r} fill="none" strokeWidth="5" className="stroke-fill-2" />
        {progress > 0 && (
          <circle
            cx="100"
            cy="100"
            r={r}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - progress)}
            className={cn(
              'transition-[stroke-dashoffset] duration-1000 ease-linear',
              tone === 'success' ? 'stroke-success' : 'stroke-accent',
            )}
          />
        )}
      </svg>
      <div className="text-center">{children}</div>
    </div>
  )
}

function Stepper({
  label,
  value,
  step,
  min,
  max,
  onChange,
}: {
  label: string
  value: number
  step: number
  min: number
  max: number
  onChange: (n: number) => void
}) {
  const btn =
    'grid size-7 place-items-center rounded-full text-fg-2 transition hover:bg-fill-2 hover:text-fg disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <div className="flex flex-col items-center gap-1 rounded-xl bg-fill px-2 py-2">
      <span className="text-xs font-medium text-fg-2">{label}</span>
      <div className="flex items-center gap-1">
        <button className={btn} aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
          <Minus className="size-3.5" />
        </button>
        <span className="tabular w-10 text-center text-sm font-semibold">{value}m</span>
        <button className={btn} aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
          <Plus className="size-3.5" />
        </button>
      </div>
    </div>
  )
}

function ActiveTimer({ session, left }: { session: FocusSession; left: number }) {
  const total = session.endsAt - session.startedAt
  const progress = total ? Math.max(0.004, 1 - left / total) : 0
  const onBreak = session.phase === 'break'
  const label = onBreak ? 'Break' : session.kind === 'pomodoro' ? `Round ${session.cycle}` : 'Focusing'
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex h-7 items-center gap-1.5 rounded-full bg-fill px-3 text-footnote font-medium">
        {onBreak ? <Coffee className="size-3.5 text-success" /> : <span className="size-1.5 animate-pulse rounded-full bg-accent" />}
        {label}
      </div>
      <Ring progress={progress} tone={onBreak ? 'success' : 'accent'}>
        <div className="tabular text-[2.75rem] leading-none font-extralight tracking-tight">{formatClock(left)}</div>
        <div className="mt-2 text-xs font-medium text-fg-2">
          {onBreak ? 'Sites are unblocked' : 'Distractions are blocked'}
        </div>
      </Ring>
      <Button variant="secondary" className="h-11 w-full rounded-full text-base text-danger" onClick={() => (stopFocus(), toast('Session ended'))}>
        End session
      </Button>
    </div>
  )
}

/** Blocked / allowed domain editor + mode + durations. */
export function FocusSettings() {
  const { config } = useFocus()
  const [draft, setDraft] = useState('')
  const key = config.listMode === 'deny' ? 'blocked' : 'allowed'
  const list = config[key]
  const update = (patch: Partial<FocusConfig>) => saveFocusConfig({ ...config, ...patch })

  function add(e: FormEvent) {
    e.preventDefault()
    const domain = cleanDomain(draft)
    if (!domain) return toast('Enter a domain like example.com')
    if (!list.includes(domain)) update({ [key]: [...list, domain] })
    setDraft('')
  }

  return (
    <div className="flex flex-col gap-4">
      <Segmented
        value={config.listMode}
        onChange={(listMode) => update({ listMode })}
        options={[
          { value: 'deny', label: 'Block these sites' },
          { value: 'allow', label: 'Only allow these' },
        ]}
      />
      <form onSubmit={add} className="flex gap-2">
        <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="example.com" />
        <Button type="submit" variant="secondary" aria-label="Add domain">
          <Plus className="size-4" /> Add
        </Button>
      </form>
      <ul className="flex flex-wrap gap-2">
        {list.map((d) => (
          <li key={d} className="flex h-8 items-center gap-1.5 rounded-full bg-fill pr-1 pl-3 text-footnote font-medium">
            {d}
            <button
              aria-label={`Remove ${d}`}
              onClick={() => update({ [key]: list.filter((x) => x !== d) })}
              className="grid size-6 place-items-center rounded-full text-fg-2 hover:bg-fill-2 hover:text-fg"
            >
              <X className="size-3.5" />
            </button>
          </li>
        ))}
        {!list.length && (
          <li className="text-sm text-fg-2">
            {config.listMode === 'deny' ? 'No sites blocked yet.' : 'Nothing allowed — every site will be blocked.'}
          </li>
        )}
      </ul>
    </div>
  )
}

export function Minutes({
  value,
  onChange,
  min = 1,
  max = 180,
}: {
  value: number
  onChange: (n: number) => void
  min?: number
  max?: number
}) {
  return (
    <div className="flex items-center gap-2">
      <Input
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Math.round(Number(e.target.value))
          if (n >= min && n <= max) onChange(n)
        }}
        className="h-8 w-16 text-center"
      />
      <span className="text-sm text-fg-2">min</span>
    </div>
  )
}
