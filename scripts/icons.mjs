// Regenerates the extension icons from assets/icon.png (512×512 source). macOS only (uses `sips`).
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

mkdirSync('public/icon', { recursive: true })
for (const s of [16, 32, 48, 96, 128]) {
  execFileSync('sips', ['-z', String(s), String(s), 'assets/icon.png', '--out', `public/icon/${s}.png`], { stdio: 'ignore' })
}
