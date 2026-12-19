import test from 'node:test'
import assert from 'node:assert/strict'
import { country, bytes, uptime, assemble, historyPoints, usedTraffic, percent, pct } from '../src/metrics.js'

test('country codes, emoji and missing regions', () => {
  assert.equal(country('US'), 'us')
  assert.equal(country('🇭🇰'), 'hk')
  assert.equal(country('unknown'), '')
  assert.equal(country(null), '')
})
test('units and absent samples', () => {
  assert.equal(bytes(0, true), '0 B/s')
  assert.equal(bytes(1024 ** 2 * 3.5, true), '3.50 MB/s')
  assert.equal(bytes(1024 ** 3 * 4), '4 GB')
  assert.equal(bytes(null), '—')
  assert.equal(pct(percent(5, 0)), '—')
  assert.equal(uptime(90000), '1天 1时')
})
test('latest status by uuid, no stale offline rates, fallback totals', () => {
  const nodes = assemble(
    {
      a: { name: 'A', weight: 2 },
      b: { name: 'B', mem_total: 100, disk_total: 40, weight: 1 },
      c: { weight: 3 },
    },
    {
      a: { online: false, cpu: 44, net_in: 1234 },
      b: {
        online: true,
        ram: 45,
        disk_total: 50,
        disk: 25,
        net_in: 20,
        net_out: 7,
        ping: { 1: { name: 'DNS' } },
      },
    },
  )
  assert.equal(nodes[0].name, 'B')
  assert.equal(nodes[0].memory, 45)
  assert.equal(nodes[0].storage, 50)
  assert.deepEqual([nodes[0].up, nodes[0].down], [7, 20])
  assert.equal(nodes[0].pings[0].name, 'DNS')
  assert.equal(nodes[1].down, undefined)
  assert.equal(nodes[2].online, false)
  assert.deepEqual(assemble({}, {}), [])
})
test('traffic policy', () => {
  assert.deepEqual(
    ['up', 'down', 'max', 'min', 'sum'].map((k) => usedTraffic(20, 5, k)),
    [20, 5, 20, 5, 25],
  )
  assert.equal(usedTraffic(undefined, 5, 'sum'), null)
})
test('both record formats, invalid samples and chronological order', () => {
  const samples = [
    { time: '2026-02-01T00:00:02Z', cpu: 10 },
    { time: 'invalid' },
    { time: '2026-02-01T00:00:00Z', cpu: 50 },
  ]
  for (const records of [samples, { a: samples }])
    assert.deepEqual(
      historyPoints({ records }, 'a').map((r) => r.cpu),
      [50, 10],
    )
  assert.deepEqual(historyPoints({ records: null }, 'x'), [])
})
