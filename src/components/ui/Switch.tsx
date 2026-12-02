import * as RadixSwitch from '@radix-ui/react-switch'
import { cn } from '@/lib/cn'

/** iOS-style toggle. */
export function Switch(props: RadixSwitch.SwitchProps) {
  return (
    <RadixSwitch.Root
      {...props}
      className={cn(
        'relative h-[1.75rem] w-[2.875rem] shrink-0 rounded-full bg-fill-2 transition-colors duration-200',
        'data-[state=checked]:bg-success disabled:opacity-40',
        props.className,
      )}
    >
      <RadixSwitch.Thumb
        className={cn(
          'block size-[24px] translate-x-[2px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.25)]',
          'transition-transform duration-200 ease-apple data-[state=checked]:translate-x-[1.25rem]',
        )}
      />
    </RadixSwitch.Root>
  )
}
