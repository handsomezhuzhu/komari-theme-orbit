import { readFileSync } from 'node:fs'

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
const entries = licenses.map((id) => id + '\n\n' + readFileSync('node_modules/' + id + '/LICENSE', 'utf8'))
entries.push('Devicon via @iconify-json/devicon\n\n' + readFileSync('licenses/devicon.txt', 'utf8'))
entries.push('Exchange rate snapshot · https://github.com/fawazahmed0/exchange-api · CC0-1.0')
export const notices = entries.join('\n\n')
