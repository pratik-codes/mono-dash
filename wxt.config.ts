import { defineConfig } from 'wxt'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  srcDir: 'src',
  // Not a dot-folder, so it is visible in Chrome's "Load unpacked" picker on macOS.
  outDir: 'dist',
  modules: ['@wxt-dev/module-react'],
  vite: () => ({ plugins: [tailwindcss()] }),
  manifest: {
    name: 'mono-dash',
    description: 'A calm, fast new-tab dashboard: links, focus, quotes and screen time.',
    permissions: [
      'storage',
      'tabs',
      'idle',
      'alarms',
      'webNavigation',
      'bookmarks',
      'favicon',
    ],
    host_permissions: [
      'https://picsum.photos/*',
      'https://fastly.picsum.photos/*',
      'https://api.unsplash.com/*',
      'https://images.unsplash.com/*',
      'https://zenquotes.io/*',
    ],
  },
})
