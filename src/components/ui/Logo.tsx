import { cn } from '@/lib/cn'

/** The app mark. The icon is solid black, so a hairline ring keeps it visible on dark surfaces. */
export function Logo({ className }: { className?: string }) {
  return (
    <img
      src="/icon/128.png"
      alt=""
      draggable={false}
      className={cn('rounded-full shadow-[var(--shadow-popover)] ring-1 ring-black/10 dark:ring-white/25', className)}
    />
  )
}
