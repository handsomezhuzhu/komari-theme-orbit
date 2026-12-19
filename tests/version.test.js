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
