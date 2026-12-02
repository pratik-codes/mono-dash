import { motion } from 'motion/react'
import { useId } from 'react'
import { cn } from '@/lib/cn'

interface Props<T extends string> {
  value: T
  onChange: (v: T) => void
  options: Array<{ value: T; label: string }>
  className?: string
}

/** Apple segmented control with a sliding thumb. */
export function Segmented<T extends string>({ value, onChange, options, className }: Props<T>) {
  const id = useId()
  return (
    <div role="tablist" className={cn('inline-flex rounded-lg bg-fill p-0.5', className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative h-7 rounded-md px-3 text-footnote font-medium transition-colors',
              active ? 'text-fg' : 'text-fg-2 hover:text-fg',
            )}
          >
            {active && (
              <motion.span
                layoutId={id}
                className="absolute inset-0 rounded-md bg-white shadow-sm dark:bg-white/18"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
