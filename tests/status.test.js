import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePingResponse, bucketPings, targets, tone, pingText } from '../src/ping.js'
import { overview, billing, elapsed } from '../src/summary.js'
import { assemble, bytes } from '../src/metrics.js'
const now = Date.parse('2026-11-30T09:00:00Z')
const hours = (h) => new Date(now + h * 3600000).toISOString()

test('zero latency is valid, loss is a negative record, empty intervals stay unknown', () => {
  const { bins, count, lost, latency, loss } = bucketPings(
    [
      { time: 0, value: 0 },
      { time: 5, value: -1 },
      { time: 6, value: 20 },
      { time: 100, value: -1 },
      { time: -1, value: 22 },
      { time: 35, value: null },
    ],
    0,
    100,
  )
  assert.deepEqual([count, lost, latency, loss], [4, 2, 10, 50])
  assert.equal(bins.length, 10)
  assert.equal(bins[1].loss, null)
  assert.equal(tone('loss', bins[1].loss), 'missing')
  assert.equal(bins[9].loss, 100)
  assert.equal(pingText(bins[9].latency, bins[9].count), '超时')
  assert.equal(pingText(null, 0), '—')
  assert.equal(pingText(0), '0 ms')
})
test('RPC history respects client, task, time bounds and chronological latest probe', () => {
  const result = {
    from: hours(-1),
    to: hours(0),
    tasks: [{ id: 5, name: 'DNS' }],
    records: [
      { time: hours(-0.5), value: -1, task_id: 5, client: 'a' },
      { time: hours(-0.8), value: 3, task_id: 5, client: 'a' },
      { time: hours(-1), value: 0, task_id: 1, client: 'b' },
      { time: hours(-2), value: 3, task_id: 5, client: 'a' },
    ],
  }
  const series = parsePingResponse(result)
  assert.equal(series.size, 2)
  assert.equal(series.get('a').summary.loss, 50)
  assert.equal(series.get('b').summary.latency, 0)
  const found = targets({ ping: { 5: { name: 'DNS', latest: 3 } } }, series.get('a'))
  assert.equal(found.featured[0].latest, -1)
  assert.equal(found.triple, false)
  assert.equal(parsePingResponse(result, 1, 'a').size, 1)
})
test('carrier labels require three distinct matching names and stable order', () => {
  const ping = [{ name: '移动' }, { name: '联通' }, { name: '电信' }]
  assert.deepEqual(
    targets({ ping }).featured.map((r) => r.name),
    ['电信', '联通', '移动'],
  )
  assert.equal(targets({ ping: [{ name: '电信联通移动' }] }).triple, false)
})
test('aggregate live usage vs all capacities and cumulative transfers', () => {
  const nodes = assemble(
    { a: { mem_total: 80, disk_total: 50 }, b: { mem_total: 60, disk_total: 10 } },
    {
      a: { online: true, net_in: 10, net_out: 14, ram: 50, disk: 25, net_total_down: 20, net_total_up: 33 },
      b: { online: false, net_in: 199, ram: 99, disk: 25, net_total_up: 1, net_total_down: 9 },
    },
  )
  assert.deepEqual(overview(nodes, now), {
    memory: 50,
    memTotal: 140,
    disk: 25,
    diskTotal: 60,
    traffic: 63,
    up: 14,
    down: 10,
    remainingCny: null,
    needsRates: false,
    sources: [],
    missing: [],
  })
  assert.equal(nodes[0].traffic, 53)
  assert.equal(overview([], now).memory, null)
  assert.equal(bytes(5.69 * 1024 ** 4), '5.69 TB')
  assert.equal(elapsed(hours(-0.3), now), '18 分钟前')
})
test('remaining value excludes unknown costs and supports explicit currency conversion', () => {
  const n = { report: {}, price: 30, billing_cycle: 30, currency: '$', expired_at: hours(24 * 13) }
  const list = [n, { ...n, currency: '¥' }, { ...n, price: -1 }, { ...n, expired_at: null }]
  const table = { date: '2026-12-19', cny: { usd: 0.125 } }
  assert.equal(overview(list, now, '', table).remainingCny, 117)
  assert.equal(overview(list, now, 'USD=7', table).remainingCny, 104)
  assert.equal(overview(list, now, 'USD=7', table).needsRates, false)
  assert.equal(billing(n, now).expiry, '+13天')
  assert.equal(billing({ ...n, expired_at: hours(-1) }, now).remaining, 0)
  assert.equal(billing({ ...n, price: -1 }, now).fee, '免费')
  assert.equal(billing({ ...n, billing_cycle: -1 }, now).remaining, null)
})
