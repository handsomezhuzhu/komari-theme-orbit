import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { cluster, home, regionCode, regionName, camera, shortest, vector } from '../src/geography.js'
import { assemble, country } from '../src/metrics.js'

test('groups by country, excluding offline rates and locations without a code', () => {
  const groups = cluster(
    assemble(
      { a: { region: ' JP ' }, b: { region: '🇯🇵' }, c: { region: 'jp' }, d: { region: '??' } },
      {
        a: { online: true, net_in: 512, net_out: 200 },
        b: { online: true, net_in: 0, net_out: 400 },
        c: { online: false, net_in: 12345, net_out: 12345 },
      },
    ),
  )
  const jp = groups.find((x) => x.code === 'jp')
  assert.deepEqual([jp.name, jp.count, jp.online, jp.down, jp.up], ['日本', 3, 2, 512, 600])
  assert.equal(groups.find((x) => x.code === 'unknown').position, undefined)
  assert.equal(country('UK'), 'gb')
})
test('all ISO flag codes have finite coordinates and local names', () => {
  const flags = JSON.parse(readFileSync('node_modules/flag-icons/country.json'))
  for (const { code, iso } of flags) {
    if (!iso) continue
    assert.equal(regionCode({ code }), code)
    assert.ok(regionName(code))
    const [lat, lon] = cluster([{ code }])[0].position
    assert.ok(Math.abs(lat) <= 90 && Math.abs(lon) <= 180, code)
  }
})
test('camera projects front and back and takes the short path across the dateline', () => {
  const projection = camera(15, 32, 120, 120, 100)
  const [x, y, z] = projection(vector(15, 32))
  assert.ok(Math.abs(x - 120) < 1e-6 && Math.abs(y - 120) < 1e-6 && z > 0.999)
  assert.ok(projection(vector(-15, -148))[2] < 0)
  assert.equal(shortest(-358), 2)
  assert.equal(shortest(358), -2)
})
test('initial camera looks towards the largest cluster', () => {
  const [lat, lon] = home(cluster([{ code: 'gb' }, { code: 'jp' }, { code: 'hk' }, { code: 'kr' }]))
  assert.ok(lat > 0 && lon > 100)
})
