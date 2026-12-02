import { type ButtonHTMLAttributes, forwardRef } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'icon'

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:brightness-110 active:brightness-95',
  secondary: 'bg-fill text-fg hover:bg-fill-2',
  ghost: 'text-fg-2 hover:bg-fill hover:text-fg',
  danger: 'bg-danger/12 text-danger hover:bg-danger/20',
}
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-footnote rounded-lg gap-1.5',
  md: 'h-9 px-4 text-sm rounded-lg gap-2',
  icon: 'size-8 rounded-lg',
}

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = 'secondary', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-medium transition',
        'duration-150 select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    />
  )
})
