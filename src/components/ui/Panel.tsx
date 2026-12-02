import * as Dialog from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type Placement = 'center' | 'bottom-left' | 'top'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Accessible name (visually hidden). */
  title: string
  placement?: Placement
  /** Darken + blur the page behind (modals). Popovers stay transparent. */
  scrim?: boolean
  /** glass: transient popovers over the wallpaper. solid: stable content surfaces (settings). */
  material?: 'glass' | 'solid'
  className?: string
  children: ReactNode
  onOpenAutoFocus?: (e: Event) => void
}

const wrapper: Record<Placement, string> = {
  center: 'grid place-items-center p-6',
  'bottom-left': 'flex items-end justify-start p-5 pb-[5.25rem]',
  top: 'flex items-start justify-center p-6 pt-[14vh]',
}

const origin: Record<Placement, string> = {
  center: 'center',
  'bottom-left': 'bottom left',
  top: 'top center',
}

/**
 * One floating-surface primitive for every popover, dialog and sheet.
 * Radix handles focus trapping, Esc and outside-click; motion handles the spring.
 */
export function Panel({
  open,
  onOpenChange,
  title,
  placement = 'center',
  scrim = true,
  material = 'glass',
  className,
  children,
  onOpenAutoFocus,
}: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className={cn('fixed inset-0 z-40', scrim && 'bg-black/25')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            </Dialog.Overlay>
            <div className={cn('pointer-events-none fixed inset-0 z-50', wrapper[placement])}>
              <Dialog.Content
                asChild
                forceMount
                onOpenAutoFocus={onOpenAutoFocus}
                aria-describedby={undefined}
                // Toasts (e.g. "Undo") live outside the dialog; clicking them must not dismiss it.
                onInteractOutside={(e) => {
                  if ((e.target as HTMLElement | null)?.closest?.('[data-toaster]')) e.preventDefault()
                }}
              >
                <motion.div
                  style={{ transformOrigin: origin[placement] }}
                  initial={{ opacity: 0, scale: 0.94, y: placement === 'top' ? -12 : 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6, transition: { duration: 0.14 } }}
                  transition={{ type: 'spring', stiffness: 460, damping: 36, mass: 0.9 }}
                  className={cn(material === 'solid' ? 'surface' : 'glass', 'pointer-events-auto rounded-3xl outline-none', className)}
                >
                  <Dialog.Title className="sr-only">{title}</Dialog.Title>
                  {children}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}

export const PanelClose = Dialog.Close
