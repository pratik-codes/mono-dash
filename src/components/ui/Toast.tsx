import { AnimatePresence, motion } from 'motion/react'
import { useSyncExternalStore } from 'react'

interface ToastAction {
  label: string
  onClick: () => void
}

interface ToastItem {
  id: number
  message: string
  action?: ToastAction
}

let items: ToastItem[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Fire-and-forget notification. */
export function toast(message: string, action?: ToastAction) {
  const id = Date.now() + Math.random()
  const dismiss = () => {
    items = items.filter((i) => i.id !== id)
    emit()
  }
  items = [
    ...items,
    { id, message, action: action && { ...action, onClick: () => (action.onClick(), dismiss()) } },
  ]
  emit()
  setTimeout(dismiss, action ? 6000 : 2600)
}

export function Toaster() {
  const list = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    () => items,
  )
  return (
    <div data-toaster className="pointer-events-none fixed inset-x-0 top-5 z-[100] flex flex-col items-center gap-2">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="glass pointer-events-auto flex items-center gap-3 rounded-full py-2 pr-3 pl-4 text-footnote font-medium"
          >
            {t.message}
            {t.action && (
              <button onClick={t.action.onClick} className="rounded-full px-2 py-0.5 font-semibold text-accent hover:bg-fill">
                {t.action.label}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
