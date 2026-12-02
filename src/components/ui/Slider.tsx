import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

interface Props {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  /** Unit suffix for the read-out, e.g. `%`. */
  unit?: string
  label: string
  className?: string
}

/** Range input with a filled track and a tabular value read-out. */
export function Slider({ value, onChange, min, max, step = 1, unit = '', label, className }: Props) {
  // Local value keeps the thumb glued to the pointer while the saved value round-trips IndexedDB.
  const [local, setLocal] = useState(value)
  const dragging = useRef(false)
  useEffect(() => {
    if (!dragging.current) setLocal(value)
  }, [value])
  const pct = ((local - min) / (max - min)) * 100
  return (
    <div className={cn('flex w-52 items-center gap-3', className)}>
      <input
        type="range"
        aria-label={label}
        className="slider"
        min={min}
        max={max}
        step={step}
        value={local}
        onPointerDown={() => (dragging.current = true)}
        onPointerUp={() => ((dragging.current = false), setLocal(value))}
        style={{ '--fill-pct': `${pct}%` } as React.CSSProperties}
        onChange={(e) => {
          const v = Number(e.target.value)
          setLocal(v)
          onChange(v)
        }}
      />
      <span className="tabular w-11 shrink-0 text-right text-footnote text-fg-2">{local}{unit}</span>
    </div>
  )
}
