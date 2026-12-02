import type { ComponentType, ReactNode } from 'react'
import { Kbd } from '@/components/ui/Kbd'
import { cn } from '@/lib/cn'

interface Props {
  icon: ComponentType<{ className?: string }>
  label: string
  shortcut?: string[]
  onClick: () => void
  active?: boolean
  /** Icon-only by default (label lives in the tooltip); primary actions show the label. */
  showLabel?: boolean
  /** Where the tooltip appears. */
  tooltip?: 'above' | 'below'
  /** Anchor the tooltip to the chip's right edge (for chips at the viewport edge). */
  alignEnd?: boolean
  /** Marks the button as a stop on the onboarding tour. */
  tour?: string
  children?: ReactNode
}

/**
 * The one control that floats over the wallpaper: 2.5rem glass chip.
 * Same height, radius, icon size and states everywhere it is used.
 */
export function DockButton({ icon: Icon, label, shortcut, onClick, active, showLabel, tooltip = 'below', alignEnd, tour, children }: Props) {
  return (
    <button
      data-tour={tour}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        'glass-chip group relative flex h-10 items-center justify-center gap-2 rounded-full text-footnote font-medium',
        'transition duration-150 hover:bg-black/40 active:scale-[0.96]',
        showLabel || children ? 'px-4' : 'w-10',
        active && 'bg-black/45',
      )}
    >
      <Icon className="size-[1.125rem] shrink-0" />
      {showLabel && <span>{label}</span>}
      {children}
      {!showLabel && (
        <span
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-10 flex items-center gap-1.5 whitespace-nowrap',
            'rounded-md bg-black/75 px-2 py-1 text-xs text-white opacity-0 shadow-sm backdrop-blur-md',
            'transition-opacity duration-150 group-hover:opacity-100 group-hover:delay-500 group-focus-visible:opacity-100',
            alignEnd ? 'right-0' : 'left-1/2 -translate-x-1/2',
            tooltip === 'below' ? 'top-full mt-2' : 'bottom-full mb-2',
          )}
        >
          {label}
          {shortcut?.map((k) => (
            <Kbd key={k} className="h-[18px] min-w-[18px] bg-white/15 px-1 text-[11px] text-white/80 shadow-none">
              {k}
            </Kbd>
          ))}
        </span>
      )}
    </button>
  )
}
