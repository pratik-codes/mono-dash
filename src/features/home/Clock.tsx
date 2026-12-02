import { useEffect, useState } from 'react'
import { CLOCK_FONTS, type Prefs } from '@/db/schema'
import { cn } from '@/lib/cn'

export function useNow(tickMs: number) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let id: number
    const schedule = () => {
      // Align to the wall clock so the seconds never drift or skip.
      const delay = tickMs - (Date.now() % tickMs) + 5
      id = window.setTimeout(() => {
        setNow(new Date())
        schedule()
      }, delay)
    }
    setNow(new Date())
    schedule()
    return () => clearTimeout(id)
  }, [tickMs])
  return now
}

export function formatTime(now: Date, prefs: Prefs) {
  return new Intl.DateTimeFormat(undefined, {
    hour: prefs.clock24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    second: prefs.showSeconds ? '2-digit' : undefined,
    hour12: !prefs.clock24h,
  })
    .format(now)
    .replace(/\s?[AP]M$/i, '')
}

export function formatDate(now: Date, prefs: Prefs) {
  const opts: Intl.DateTimeFormatOptions =
    prefs.dateFormat === 'short'
      ? { weekday: 'short', day: 'numeric', month: 'short' }
      : prefs.dateFormat === 'numeric'
        ? { dateStyle: 'short' }
        : { weekday: 'long', day: 'numeric', month: 'long' }
  return new Intl.DateTimeFormat(undefined, opts).format(now)
}

/** Base font sizes (before the user's size %). Home is viewport-relative; the preview is fixed. */
export interface FaceSizes {
  time: string
  date: string
  dateOnly: string
}
export const HOME_SIZES: FaceSizes = {
  time: 'clamp(5rem, 16vmin + 1.5rem, 13rem)',
  date: 'clamp(1.125rem, 2.1vmin + 0.5rem, 1.75rem)',
  dateOnly: 'clamp(2rem, 5vmin, 3.5rem)',
}

/**
 * Time + date with the user's typography. The time owns the centre; the date hangs above or below it.
 * Letter-spacing adds a trailing gap after the last glyph, so each element is nudged by half the
 * spacing to keep the visible ink (not the box) centred.
 */
export function ClockFace({ prefs, now, sizes = HOME_SIZES }: { prefs: Prefs; now: Date; sizes?: FaceSizes }) {
  const stack = CLOCK_FONTS[prefs.clockFont].stack
  const date = formatDate(now, prefs)
  const timeLs = prefs.clockSpacing / 100
  const dateLs = prefs.dateSpacing / 100
  const above = prefs.datePosition === 'above'
  const dateStyle = (size: string) => ({
    fontFamily: stack,
    fontWeight: prefs.dateWeight,
    fontSize: `calc(${size} * ${prefs.dateSize / 100})`,
    letterSpacing: `${dateLs}em`,
  })

  return (
    <div className={cn('relative text-center', prefs.clockShadow ? 'text-on-wallpaper' : 'text-white')}>
      {prefs.showClock ? (
        <>
          {prefs.showDate && (
            <div
              className={cn(
                'absolute left-1/2 leading-tight whitespace-nowrap opacity-90',
                above ? 'bottom-full mb-[0.6vmin]' : 'top-full mt-[0.6vmin]',
                prefs.dateUppercase && 'uppercase',
              )}
              style={{ ...dateStyle(sizes.date), transform: `translateX(calc(-50% + ${dateLs / 2}em))` }}
            >
              {date}
            </div>
          )}
          <div
            data-clock
            className={cn('leading-[0.9]', (prefs.showSeconds || prefs.clockFont === 'mono') && 'tabular')}
            style={{
              fontFamily: stack,
              fontWeight: prefs.clockWeight,
              fontSize: `calc(${sizes.time} * ${prefs.clockSize / 100})`,
              letterSpacing: `${timeLs}em`,
              transform: `translate(${timeLs / 2}em, -0.02em)`,
            }}
          >
            {formatTime(now, prefs)}
          </div>
        </>
      ) : (
        <div
          className={cn('leading-tight', prefs.dateUppercase && 'uppercase')}
          style={{ ...dateStyle(sizes.dateOnly), transform: `translateX(${dateLs / 2}em)` }}
        >
          {date}
        </div>
      )}
    </div>
  )
}

/** The hero, centred on the viewport. */
export function Clock({ prefs }: { prefs: Prefs }) {
  const now = useNow(prefs.showSeconds ? 1000 : 1000 * 60)
  if (!prefs.showClock && !prefs.showDate) return null
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center select-none">
      <ClockFace prefs={prefs} now={now} />
    </div>
  )
}
