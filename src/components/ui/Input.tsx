import { type InputHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/cn'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...rest }, ref) {
    return (
      <input
        ref={ref}
        className={cn(
          'h-9 w-full rounded-lg bg-fill px-3 text-sm text-fg placeholder:text-fg-3',
          'transition outline-none focus:bg-fill-2 focus:ring-2 focus:ring-accent/60',
          className,
        )}
        {...rest}
      />
    )
  },
)
