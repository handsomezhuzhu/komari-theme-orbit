import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchRates, quote, manualRates, validRates } from '../src/rates.js'
import { interpolate } from '../src/roll.js'
import { overview, billing } from '../src/summary.js'
import { bytes } from '../src/metrics.js'

test('foreign units per CNY are inverted and manual rates are not inverted', () => {
  const live = { date: '2026-12-19', cny: { cny: 1, usd: 0.125, eur: 0.12, jpy: 20 } }
  const manual = manualRates(' USD = 7.2，EUR=8 JPY=-2 CNY=999')
  assert.equal(quote('USD', manual, live).rate, 7.2)
  assert.equal(quote('EUR', manual, live).rate, 8)
  assert.equal(quote('JPY', manual, live).rate, 0.05)
  assert.equal(quote('CNY', manual, live).rate, 1)
  assert.equal(quote('USD', new Map(), live).rate, 8)
  assert.equal(quote('USD', new Map()).rate > 1, true)
  assert.equal(validRates(live, Date.parse('2026-12-19')), true)
  assert.equal(validRates({ ...live, cny: { usd: -1 } }, Date.now()), false)
})
test('mixed currencies, missing quotes and CNY-only totals', () => {
  const now = Date.parse('2026-11-01')
  const node = (currency, price) => ({
    currency,
    price,
    billing_cycle: 30,
    expired_at: '2026-12-01',
    report: {},
  })
  const items = [
    node('￥', 10),
    node('RMB', 2),
    node('HK$', 10),
    node('日元', 1000),
    node('€', 0.5),
    node('???', 9),
  ]
  const d = overview(items, now, 'HKD=0.9 JPY=0.05 EUR=8')
  assert.equal(d.remainingCny, 75)
  assert.deepEqual(d.missing, ['???'])
  assert.equal(overview([node('???', 8)], now).remainingCny, null)
  assert.equal(overview([node('CNY', 12)], now).needsRates, false)
  assert.equal(billing(node('HK$', 10), now).fee, 'HK$10/月')
})
test('rolling figures stay bounded, ease out and convert after interpolation', () => {
  assert.equal(interpolate(10, 90, -1), 10)
  assert.equal(interpolate(10, 90, 275), 80)
  assert.equal(interpolate(90, 10, 275), 20)
  assert.equal(interpolate(90, 10, 600), 10)
  const k = 1024
  assert.equal(bytes(interpolate(512 * k, 1.5 * k * k, 275), true), '1.38 MB/s')
  assert.equal(bytes(interpolate(1.5 * k * k, 512 * k, 275), true), '640 KB/s')
})
test('fetch daily quotes once, fall back to cached table during outage', async (t) => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => store.get(key), setItem: (key, value) => store.set(key, value) },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })
  const now = Date.parse('2027-01-03T12:00:00Z')
  const mock = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true,
    json: async () => ({ date: '2027-01-03', cny: { cny: 1, usd: 0.13, eur: 0.14 } }),
  }))
  const fetched = await fetchRates(now)
  assert.equal(fetched.cny.usd, 0.13)
  assert.deepEqual(await fetchRates(now + 60000), fetched)
  assert.equal(mock.mock.callCount(), 1)
  mock.mock.mockImplementation(async () => {
    throw new Error('offline')
  })
  assert.deepEqual(await fetchRates(now + 86400001), fetched)
  assert.equal(mock.mock.callCount(), 3)
})
