import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { notices } from './notices.mjs'

const dir = 'dist-pages/'
const html = readFileSync(dir + 'index.html', 'utf8')
  .replace('<title>Komari Monitor</title>', '<title>Komari Orbit · 在线预览</title>')
  .replace(
    'A simple server monitor tool.',
    'Komari Orbit 主题在线预览，交互式 ASCII 地球、实时指标与多目标延迟历史（模拟数据）。',
  )
  .replace(
    '<link rel="icon" href="/favicon.ico" />',
    '<meta name="theme-color" content="#191918" />\n    <meta property="og:title" content="Komari Orbit · 在线预览" />\n    <meta property="og:description" content="交互式 ASCII 地球、实时滚动指标与多目标延迟丢包历史的 Komari 监控主题在线预览。" />\n    <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Cpath fill=%22%23fa7319%22 d=%22M0 0h32v11L18 18 12 32H0zM32 15v17H16l5-11z%22/%3E%3C/svg%3E" />',
  )

// The site runs under a repository subdirectory on GitHub Pages.
assert(html.includes('src="./assets/'))
for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
  if (!url.startsWith('data:')) assert(url.startsWith('./') && existsSync(dir + url), url)
}
const scripts = readdirSync(dir + 'assets')
  .filter((name) => name.endsWith('.js'))
  .map((name) => readFileSync(dir + 'assets/' + name, 'utf8'))
  .join('\n')
assert(scripts.includes('HK-01') && scripts.includes('演示数据'), 'Missing demo data')
assert(!/\/api\/(public|rpc2)/.test(scripts), 'Komari API found in the Pages build')
writeFileSync(dir + 'index.html', html)
writeFileSync(dir + 'NOTICE.txt', notices)
