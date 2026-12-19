import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

test('theme, package and lockfile versions agree', () => {
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
  const { version } = read('komari-theme.json')
  const lock = read('package-lock.json')
  assert.match(version, /^\d+\.\d+\.\d+$/)
  assert.equal(read('package.json').version, version)
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
})

test('Komari can resolve the Orbit update repository from its manifest', () => {
  const theme = JSON.parse(readFileSync('komari-theme.json', 'utf8'))
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'))
  assert.equal(theme.short, 'Orbit')
  assert.equal(theme.author, 'handsomezhuzhu')
  assert.equal(theme.author, pkg.author)
  assert.equal(theme.url, 'https://github.com/' + theme.author + '/' + pkg.name)
  assert.equal(pkg.repository.url, 'git+' + theme.url + '.git')
})
