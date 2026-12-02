import { Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Panel } from '@/components/ui/Panel'
import { faviconUrl } from '@/lib/favicon'
import { FocusTimer } from './FocusControls'
import { useFocus } from './client'

export function FocusPanel({
  open,
  onOpenChange,
  onConfigure,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  onConfigure: () => void
}) {
  const { config } = useFocus()
  const deny = config.listMode === 'deny'
  const list = deny ? config.blocked : config.allowed
  return (
    <Panel open={open} onOpenChange={onOpenChange} title="Focus" placement="center" material="solid" className="w-[22rem] p-6 pb-4">
      <FocusTimer />
      <div className="mt-6 flex items-center gap-3 border-t border-sep pt-3">
        <div className="flex shrink-0 -space-x-1.5">
          {list.slice(0, 4).map((d) => (
            <img
              key={d}
              src={faviconUrl(`https://${d}`)}
              alt=""
              className="size-5 rounded-full bg-white object-contain p-0.5 ring-2 ring-[var(--surface-solid)]"
            />
          ))}
        </div>
        <span className="min-w-0 flex-1 truncate text-xs text-fg-2">
          {deny ? `Blocking ${list.length} ${list.length === 1 ? 'site' : 'sites'}` : `Allowing only ${list.length}`}
        </span>
        <Button variant="ghost" size="sm" onClick={onConfigure}>
          <Settings2 className="size-3.5" /> Edit
        </Button>
      </div>
    </Panel>
  )
}
