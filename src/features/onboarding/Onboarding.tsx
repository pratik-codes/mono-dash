import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Kbd } from '@/components/ui/Kbd'
import { Logo } from '@/components/ui/Logo'
import { setPref } from '@/db/prefs'
import { cn } from '@/lib/cn'
import { HOTKEYS } from '@/lib/hotkeys'
import { TOUR_STEPS, type TourStep } from './steps'

type Phase = 'welcome' | 'tour' | 'done'

const PAD = 8
const GAP = 14

/**
 * First-run flow: ask for a name, walk through the app with a spotlight tour, then get out of
 * the way. The tour can be skipped at any point; either way it is marked complete.
 */
export function Onboarding({ initialName }: { initialName: string }) {
  const [phase, setPhase] = useState<Phase>('welcome')
  const [name, setName] = useState(initialName)
  const [index, setIndex] = useState(0)
  // Resolved when the tour starts, so a hidden element (e.g. clock turned off) is simply skipped.
  const [steps, setSteps] = useState<TourStep[]>([])

  const finish = () => {
    void setPref('onboarded', true)
  }

  const submitName = (trimmed: string) => {
    void setPref('userName', trimmed)
    setName(trimmed)
    setSteps(TOUR_STEPS.filter((s) => document.querySelector(s.target)))
    setIndex(0)
    setPhase('tour')
  }

  const next = () => (index >= steps.length - 1 ? setPhase('done') : setIndex(index + 1))
  const back = () => {
    if (phase === 'done') {
      if (steps.length) setPhase('tour')
      else setPhase('welcome')
    } else if (index === 0) setPhase('welcome')
    else setIndex(index - 1)
  }

  // Tour keyboard: arrows to move, Esc to skip. (Enter activates the focused button natively.)
  useEffect(() => {
    if (phase === 'welcome') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish()
      else if (e.key === 'ArrowRight' && phase === 'tour') next()
      else if (e.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Nothing on screen to point at: go straight to the end card.
  useEffect(() => {
    if (phase === 'tour' && steps.length === 0) setPhase('done')
  }, [phase, steps.length])

  return (
    <div className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Welcome to mono-dash">
      {phase === 'tour' && steps[index] ? (
        <Spotlight key="tour" step={steps[index]} index={index} total={steps.length} onNext={next} onBack={back} onSkip={finish} />
      ) : (
        <>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-xl" />
          <div className="absolute inset-0 grid place-items-center p-6">
            <AnimatePresence mode="wait" initial>
              {phase === 'welcome' ? (
                <Welcome key="welcome" name={name} onSubmit={submitName} />
              ) : (
                <Done key="done" name={name} onFinish={finish} />
              )}
            </AnimatePresence>
          </div>
        </>
      )}
    </div>
  )
}

const cardMotion = {
  initial: { opacity: 0, scale: 0.96, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98, y: -6 },
  transition: { type: 'spring', stiffness: 420, damping: 34 },
} as const

function Welcome({ name, onSubmit }: { name: string; onSubmit: (name: string) => void }) {
  const [value, setValue] = useState(name)
  const trimmed = value.trim()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (trimmed) onSubmit(trimmed)
  }
  return (
    <motion.form
      onSubmit={submit}
      {...cardMotion}
      className="surface flex w-full max-w-[26rem] flex-col items-center rounded-3xl p-8 text-center"
    >
      <Logo className="mb-5 size-16" />
      <h1 className="text-page font-semibold tracking-tight">Welcome to mono-dash</h1>
      <p className="mt-2 text-sm text-fg-2">A calm new tab for the things you do every day. First, what should we call you?</p>
      <Input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value.slice(0, 40))}
        placeholder="Your name"
        aria-label="Your name"
        autoComplete="given-name"
        className="mt-6 h-11 text-center text-base"
      />
      <Button type="submit" variant="primary" disabled={!trimmed} className="mt-3 h-11 w-full">
        Continue <ArrowRight className="size-4" />
      </Button>
      <p className="mt-4 text-xs text-fg-3">Stored only on this device.</p>
    </motion.form>
  )
}

function Done({ name, onFinish }: { name: string; onFinish: () => void }) {
  const search = HOTKEYS.find((h) => h.id === 'search')!.keys
  return (
    <motion.div {...cardMotion} className="surface flex w-full max-w-[26rem] flex-col items-center rounded-3xl p-8 text-center">
      <div className="mb-5 grid size-16 place-items-center rounded-full bg-success/15 text-success">
        <Check className="size-8" />
      </div>
      <h1 className="text-page font-semibold tracking-tight">You’re all set, {name}</h1>
      <p className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-sm text-fg-2">
        Press
        {search.map((k) => (
          <Kbd key={k}>{k}</Kbd>
        ))}
        any time to search. Enjoy your new tab.
      </p>
      <Button autoFocus variant="primary" onClick={onFinish} className="mt-6 h-11 w-full">
        Get started
      </Button>
    </motion.div>
  )
}

interface Rect {
  top: number
  left: number
  width: number
  height: number
  radius: number
}

function measure(el: Element): Rect {
  const r = el.getBoundingClientRect()
  const br = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0
  return { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2, radius: br ? br + PAD : 20 }
}

function Spotlight({
  step,
  index,
  total,
  onNext,
  onBack,
  onSkip,
}: {
  step: TourStep
  index: number
  total: number
  onNext: () => void
  onBack: () => void
  onSkip: () => void
}) {
  const [rect, setRect] = useState<Rect | null>(null)
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight })

  useLayoutEffect(() => {
    const update = () => {
      const el = document.querySelector(step.target)
      if (el) {
        const m = measure(el)
        setRect((p) => (p && p.top === m.top && p.left === m.left && p.width === m.width && p.height === m.height ? p : m))
      }
      setVp({ w: window.innerWidth, h: window.innerHeight })
    }
    update()
    window.addEventListener('resize', update)
    // The target can move (fonts loading, quote arriving): keep tracking it.
    const id = window.setInterval(update, 400)
    return () => {
      window.removeEventListener('resize', update)
      clearInterval(id)
    }
  }, [step.target])

  const cardStyle = useMemo(() => {
    if (!rect) return undefined
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const width = Math.min(rem * 23, vp.w - 32)
    const cx = rect.left + rect.width / 2
    const left = Math.min(Math.max(cx - width / 2, 16), vp.w - width - 16)
    const below = rect.top + rect.height / 2 < vp.h / 2
    return below
      ? { left, width, top: Math.min(rect.top + rect.height + GAP, vp.h - 16) }
      : { left, width, bottom: Math.min(vp.h - rect.top + GAP, vp.h - 16) }
  }, [rect, vp])

  if (!rect || !cardStyle) return null
  return (
    <>
      {/* Click shield: the page underneath is inert during the tour. */}
      <div className="absolute inset-0" />
      <div
        className="pointer-events-none fixed ring-2 ring-white/70 transition-[top,left,width,height,border-radius] duration-300 ease-apple"
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          borderRadius: rect.radius,
          boxShadow: '0 0 0 100vmax rgba(0, 0, 0, 0.58)',
        }}
      />
      <motion.div
        key={step.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        className="surface fixed rounded-2xl p-5"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-title font-semibold tracking-tight">{step.title}</h2>
          <button
            onClick={onSkip}
            className="-mt-0.5 shrink-0 rounded-md px-1.5 py-0.5 text-xs font-medium text-fg-2 transition hover:bg-fill hover:text-fg"
          >
            Skip tour
          </button>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-fg-2">{step.body}</p>
        {step.shortcut && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-fg-2">
            Shortcut
            {step.shortcut.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </div>
        )}
        <div className="mt-4 flex items-center justify-between">
          <div className="flex gap-1.5" aria-label={`Step ${index + 1} of ${total}`}>
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={cn('size-1.5 rounded-full transition-colors', i === index ? 'bg-accent' : 'bg-fill-2')} />
            ))}
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={onBack}>
              <ArrowLeft className="size-3.5" /> Back
            </Button>
            <Button size="sm" variant="primary" autoFocus onClick={onNext}>
              Next <ArrowRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </motion.div>
    </>
  )
}
