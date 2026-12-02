import { toast } from '@/components/ui/Toast'
import { deleteStash, restoreStash, stashTabs } from './stash'

/** Stash the current window and tell the user, with a one-tap undo. */
export async function stashNow() {
  try {
    const stash = await stashTabs()
    if (!stash) return toast('No other tabs to stash')
    const n = stash.tabs.length
    toast(`Stashed ${n} ${n === 1 ? 'tab' : 'tabs'}`, {
      label: 'Undo',
      onClick: async () => {
        await restoreStash(stash)
        await deleteStash(stash.id)
      },
    })
  } catch (e) {
    console.error(e)
    toast('Couldn’t stash tabs')
  }
}
