import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

const target = process.env.KOMARI_URL
export default defineConfig(({ command }) => ({
  plugins: [vue()],
  define: { __DEMO__: JSON.stringify(!target && command === 'serve') },
  server: { proxy: target ? { '/api': { target, changeOrigin: true } } : undefined },
  build: { assetsInlineLimit: 0, reportCompressedSize: false },
}))
