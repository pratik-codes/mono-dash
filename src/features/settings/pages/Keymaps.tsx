import { Group, Row } from '@/components/ui/Group'
import { Kbd } from '@/components/ui/Kbd'
import { HOTKEYS } from '@/lib/hotkeys'

export function Keymaps() {
  return (
    <Group footer="Single-key shortcuts work whenever you’re not typing in a field.">
      {HOTKEYS.map((h) => (
        <Row key={h.id} label={h.label} hint={h.description}>
          <span className="flex gap-1">
            {h.keys.map((k) => (
              <Kbd key={k}>{k}</Kbd>
            ))}
          </span>
          {h.alt && (
            <>
              <span className="text-xs text-fg-3">or</span>
              <span className="flex gap-1">
                {h.alt.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            </>
          )}
        </Row>
      ))}
    </Group>
  )
}
