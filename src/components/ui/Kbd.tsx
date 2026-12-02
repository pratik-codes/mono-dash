import { cn } from '@/lib/cn'

export function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-[1.375rem] min-w-[1.375rem] items-center justify-center rounded-md px-1.5',
        'bg-fill font-sans text-xs font-medium text-fg-2',
        'shadow-[inset_0_-1px_0_var(--sep)]',
        className,
      )}
    >
      {children}
    </kbd>
  )
}
