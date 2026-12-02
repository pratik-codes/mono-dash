import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** Inset grouped list, as in macOS System Settings. */
export function Group({
  title,
  footer,
  children,
}: {
  title?: string
  footer?: string
  children: ReactNode
}) {
  return (
    <section className="mb-6">
      {title && (
        <h3 className="mb-1.5 px-3 text-xs font-medium tracking-wide text-fg-2 uppercase">{title}</h3>
      )}
      <div className="divide-y divide-sep overflow-hidden rounded-xl bg-fill/60">
        {children}
      </div>
      {footer && <p className="mt-1.5 px-3 text-xs leading-relaxed text-fg-2">{footer}</p>}
    </section>
  )
}

export function Row({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: string
  children?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex min-h-[3rem] items-center justify-between gap-4 px-4 py-2.5', className)}>
      <div className="min-w-0">
        <div className="text-sm font-medium text-fg">{label}</div>
        {hint && <div className="mt-0.5 text-xs leading-snug text-fg-2">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  )
}
