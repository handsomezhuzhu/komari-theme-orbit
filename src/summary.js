import { manualRates, quote } from './rates.js'
const day = 86400000
const aliases = {
  $: 'USD',
  US$: 'USD',
  '¥': 'CNY',
  '￥': 'CNY',
  RMB: 'CNY',
  人民币: 'CNY',
  元: 'CNY',
  'CN¥': 'CNY',
  'CN￥': 'CNY',
  美元: 'USD',
  美金: 'USD',
  港币: 'HKD',
  港元: 'HKD',
  台币: 'TWD',
  新台币: 'TWD',
  日元: 'JPY',
  日圆: 'JPY',
  欧元: 'EUR',
  英镑: 'GBP',
  '₩': 'KRW',
  '₽': 'RUB',
  '₹': 'INR',
  CA$: 'CAD',
  AU$: 'AUD',
  S$: 'SGD',
  'JP￥': 'JPY',
  '€': 'EUR',
  '£': 'GBP',
  HK$: 'HKD',
  NT$: 'TWD',
  'JP¥': 'JPY',
}
const symbols = { USD: '$', CNY: '¥', EUR: '€', GBP: '£', JPY: '¥', HKD: 'HK$', TWD: 'NT$' }
export function billing(node, now) {
  const unit = String(node.currency || '$')
    .trim()
    .toUpperCase()
  const currency = Object.hasOwn(aliases, unit) ? aliases[unit] : unit
  const symbol = Object.hasOwn(symbols, currency) ? symbols[currency] : ''
  const price = Number(node.price)
  const cycle = Number(node.billing_cycle)
  const end = Date.parse(node.expired_at)
  const days = (end - now) / day
  const perpetual = days > 36500
  let remaining = null
  if (price === -1) remaining = 0
  else if (Number.isFinite(price) && price > 0 && Number.isFinite(days)) {
    if (days <= 0) remaining = 0
    else if (perpetual) remaining = price
    else if (cycle > 0) remaining = (price * days) / cycle
  }
  const periods = [
    [27, 32, '月'],
    [87, 95, '季'],
    [175, 185, '半年'],
    [360, 370, '年'],
    [720, 750, '2年'],
    [1080, 1150, '3年'],
    [1800, 1850, '5年'],
  ]
  const period =
    periods.find(([lo, hi]) => cycle >= lo && cycle <= hi)?.[2] ||
    (cycle > 0 ? cycle + '天' : cycle === -1 ? '一次性' : '')
  const fee =
    price === -1
      ? '免费'
      : price > 0
        ? (symbol || currency + ' ') + Number(price.toFixed(2)) + (period ? '/' + period : '')
        : '未设置'
  const expiry = !Number.isFinite(days)
    ? ''
    : perpetual
      ? '长期'
      : days <= 0
        ? '已到期'
        : '+' + Math.ceil(days) + '天'
  return { fee, expiry, currency, symbol, remaining, days }
}
export function sum(nodes, get) {
  let result = null
  for (const n of nodes) {
    const v = get(n)
    if (Number.isFinite(v) && v >= 0) result = (result ?? 0) + v
  }
  return result
}
export function overview(nodes, now, rateText = '', table) {
  const live = nodes.filter((n) => n.online)
  const manual = manualRates(rateText)
  const sources = new Set(),
    missing = new Set()
  let remainingCny = null,
    needsRates = false
  for (const node of nodes) {
    const { remaining, currency } = billing(node, now)
    if (remaining === null || Number(node.price) === -1) continue
    if (remaining === 0) {
      remainingCny ??= 0
      continue
    }
    if (currency !== 'CNY' && !manual.has(currency)) needsRates = true
    const fx = quote(currency, manual, table)
    if (!fx) {
      missing.add(currency)
      continue
    }
    if (fx.source) sources.add(fx.source)
    remainingCny = (remainingCny ?? 0) + remaining * fx.rate
  }
  return {
    memory: sum(live, (n) => n.report.ram),
    memTotal: sum(nodes, (n) => n.mem),
    disk: sum(live, (n) => n.report.disk),
    diskTotal: sum(nodes, (n) => n.disk),
    remainingCny,
    needsRates,
    sources: [...sources],
    missing: [...missing],
    traffic: sum(
      nodes.flatMap((n) => [n.report.net_total_up, n.report.net_total_down]),
      (v) => v,
    ),
    up: sum(live, (n) => n.up),
    down: sum(live, (n) => n.down),
  }
}
export function elapsed(time, now) {
  const age = now - Date.parse(time)
  if (!Number.isFinite(age) || Date.parse(time) <= 0) return '暂无上报'
  if (age < 60000) return '刚刚'
  if (age < 3600000) return Math.floor(age / 60000) + ' 分钟前'
  if (age < day) return Math.floor(age / 3600000) + ' 小时前'
  return Math.floor(age / day) + ' 天前'
}
