import { Button } from '@/components/ui/Button'
import { Logo } from '@/components/ui/Logo'
import { formatClock, stopFocus, useFocus, useRemaining } from '@/features/focus/client'
import { useEffect } from 'react'

/** Shown instead of a blocked site while a focus session is running. */
export function Blocked() {
  const original = new URLSearchParams(location.search).get('url')
  const site = (() => {
    try {
      return original ? new URL(original).hostname.replace(/^www\./, '') : null
    } catch {
      return null
    }
  })()
  const { session, ready } = useFocus()
  const left = useRemaining(session)
  const active = session?.phase === 'work'

  useEffect(() => {
    document.documentElement.classList.add('dark')
  }, [])

  // Session ended (or was stopped): send the user on their way.
  useEffect(() => {
    if (!ready || active) return
    if (original) location.replace(original)
    else history.back()
  }, [ready, active, original])

  return (
    <main className="grid h-full place-items-center bg-[radial-gradient(70%_60%_at_50%_0%,rgba(88,86,214,0.35),transparent_70%),#0b0b0f] p-6 text-fg">
      <div className="glass flex w-full max-w-sm flex-col items-center rounded-3xl p-8 text-center">
        <Logo className="mb-5 size-14" />
        <h1 className="text-2xl font-semibold tracking-tight">Stay focused</h1>
        <p className="mt-2 text-sm text-fg-2">
          {site ? <b className="font-medium text-fg">{site}</b> : 'This site'} is paused until your
          session ends.
        </p>
        <div className="tabular my-6 text-6xl font-extralight tracking-tight">{active ? formatClock(left) : '--:--'}</div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => history.back()}>
            Go back
          </Button>
          <Button variant="danger" onClick={() => stopFocus()}>
            End session
          </Button>
        </div>
      </div>
    </main>
  )
}
