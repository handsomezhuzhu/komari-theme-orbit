import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { zipSync, unzipSync } from 'fflate'
import assert from 'node:assert/strict'

const metadata = JSON.parse(readFileSync('komari-theme.json'))
const zip = 'komari-theme-orbit-' + metadata.version + '.zip'
const licenses = [
  'vue',
  'dompurify',
  '@lucide/vue',
  'flag-icons',
  'world-atlas',
  'country-json',
  '@fontsource-variable/inter',
  '@fontsource/ibm-plex-mono',
]
const notices = licenses.map((id) => id + '\n\n' + readFileSync('node_modules/' + id + '/LICENSE', 'utf8'))
notices.push('Devicon via @iconify-json/devicon\n\n' + readFileSync('licenses/devicon.txt', 'utf8'))
notices.push('Exchange rate snapshot · https://github.com/fawazahmed0/exchange-api · CC0-1.0')
writeFileSync('dist/NOTICE.txt', notices.join('\n\n'))
const files = [
  'komari-theme.json',
  metadata.preview,
  ...readdirSync('dist', { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => (e.parentPath + '/' + e.name).replaceAll('\\', '/')),
]
const archive = zipSync(Object.fromEntries(files.map((name) => [name, readFileSync(name)])))
const check = unzipSync(archive)
assert(check[metadata.preview] && check['komari-theme.json'] && check['dist/index.html'])
const html = new TextDecoder().decode(check['dist/index.html'])
assert(html.includes('<title>Komari Monitor</title>') && html.includes('A simple server monitor tool.'))
for (const [, asset] of html.matchAll(/(?:href|src)="(\/assets\/[^"]+)"/g))
  assert(check['dist' + asset], asset)
for (const file of files.filter((n) => n.endsWith('.js'))) {
  const js = new TextDecoder().decode(check[file])
  assert(!js.includes('HK-01') && !js.includes('演示数据'), 'Demo data in production build')
}
writeFileSync(zip, archive)
console.log(zip, files.length, 'files,', archive.length, 'bytes')
