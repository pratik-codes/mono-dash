import { FocusSettings, FocusTimer, Minutes } from '@/features/focus/FocusControls'
import { saveFocusConfig, useFocus } from '@/features/focus/client'
import { Group, Row } from '@/components/ui/Group'

export function FocusPage() {
  const { config } = useFocus()
  const update = (patch: Partial<typeof config>) => saveFocusConfig({ ...config, ...patch })
  return (
    <>
      <div className="mb-8 rounded-xl bg-fill/60 p-6">
        <div className="mx-auto max-w-xs">
          <FocusTimer />
        </div>
      </div>

      <Group title="Sites" footer="Blocked sites redirect to a calm page until the session ends. Breaks unblock everything.">
        <div className="p-4">
          <FocusSettings />
        </div>
      </Group>

      <Group title="Durations">
        <Row label="Focus session">
          <Minutes value={config.focusMinutes} onChange={(n) => update({ focusMinutes: n })} />
        </Row>
        <Row label="Pomodoro work">
          <Minutes value={config.pomodoroWorkMinutes} onChange={(n) => update({ pomodoroWorkMinutes: n })} />
        </Row>
        <Row label="Pomodoro break">
          <Minutes value={config.pomodoroBreakMinutes} onChange={(n) => update({ pomodoroBreakMinutes: n })} max={60} />
        </Row>
      </Group>
    </>
  )
}
