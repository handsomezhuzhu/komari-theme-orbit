import reference from './cny-reference.json' with { type: 'json' }

const day = 86400000
const cacheKey = 'orbit.fx.cny.v1'
const positive = (n) => Number.isFinite(n) && n > 0
export function manualRates(text = '') {
  const rates = new Map()
  for (const item of String(text)
    .replace(/\s*=\s*/g, '=')
    .split(/[,，\s]+/)) {
    const [name, value] = item.split('=')
    if (name && positive(Number(value))) rates.set(name.toUpperCase(), Number(value))
  }
  return rates
}
// Public quotes are foreign units per yuan. Manual rates are yuan per foreign unit.
export function quote(code, manual, table = reference) {
  if (code === 'CNY') return { rate: 1 }
  if (manual.has(code)) return { rate: manual.get(code), source: '手动汇率' }
  const name = code.toLowerCase()
  const data = positive(table.cny[name]) ? table : reference
  if (!positive(data.cny[name])) return null
  return { rate: 1 / data.cny[name], source: (data === reference ? '参考汇率 ' : '汇率 ') + data.date }
}
export function validRates(data, now) {
  return (
    data?.cny?.cny === 1 &&
    positive(data.cny.usd) &&
    positive(data.cny.eur) &&
    /^\d{4}-\d{2}-\d{2}$/.test(data.date) &&
    data.date >= reference.date &&
    Date.parse(data.date) <= now + day
  )
}
export function cachedRates(now = Date.now()) {
  try {
    const data = JSON.parse(localStorage.getItem(cacheKey))
    if (validRates(data, now)) return data
  } catch {
    /* Storage can be disabled. */
  }
  return reference
}
export async function fetchRates(now = Date.now()) {
  const cached = cachedRates(now)
  if (cached.date === new Date(now).toISOString().slice(0, 10) || now - cached.checked < day) return cached
  for (const url of [
    reference.source,
    'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/cny.min.json',
  ]) {
    try {
      const response = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(4500),
      })
      if (!response.ok) continue
      const data = await response.json()
      if (!validRates(data, now) || data.date < cached.date) continue
      const table = { date: data.date, cny: data.cny, checked: now }
      try {
        localStorage.setItem(cacheKey, JSON.stringify(table))
      } catch {
        /* Use in-memory quotes only. */
      }
      return table
    } catch {
      /* Try the mirror before using the last known table. */
    }
  }
  return cached
}
