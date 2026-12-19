import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { icons } = require('@iconify-json/devicon/icons.json')
const systems = [
  'debian',
  'ubuntu',
  'centos',
  'fedora',
  'archlinux',
  'almalinux',
  'rockylinux',
  'linuxmint',
  'freebsd',
  'opensuse',
  'windows11',
  'redhat',
  'apple',
  'linux',
]
const artwork = Object.fromEntries(
  systems.map((name) => [
    name,
    'data:image/svg+xml,' +
      encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">' + icons[name].body + '</svg>',
      ),
  ]),
)

const target = process.env.KOMARI_URL
export default defineConfig(({ command, mode }) => ({
  plugins: [vue()],
  define: {
    __DEMO__: JSON.stringify(mode === 'pages' || (!target && command === 'serve')),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __THEME_VERSION__: JSON.stringify(require('./komari-theme.json').version),
    __OS_ICONS__: JSON.stringify(artwork),
  },
  server: { proxy: target ? { '/api': { target, changeOrigin: true } } : undefined },
  build: { assetsInlineLimit: 0, reportCompressedSize: false },
}))
