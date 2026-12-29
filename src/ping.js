// Komari reports a negative latency for a lost probe. No sample is not a loss.
function counter() {
  return { count: 0, lost: 0, sum: 0, latency: null, loss: null }
}
function add(row, value) {
  row.count++
  if (value < 0) row.lost++
  else row.sum += value
  row.loss = (row.lost * 100) / row.count
  row.latency = row.count === row.lost ? null : Math.round(row.sum / (row.count - row.lost))
}
export function bucketPings(records, from, to, segments = 10) {
  const span = (to - from) / segments
  const bins = Array.from({ length: segments }, (_, i) => ({
    ...counter(),
    from: from + i * span,
    to: from + (i + 1) * span,
  }))
  const stats = counter()
  for (const r of records) {
    if (!Number.isFinite(r.value) || !Number.isFinite(r.time) || r.time < from || r.time > to || !(span > 0))
      continue
    const index = Math.min(segments - 1, Math.floor((r.time - from) / span))
    add(bins[index], r.value)
    add(stats, r.value)
  }
  return { ...stats, bins }
}
function orderTasks(tasks = []) {
  return (Array.isArray(tasks) ? tasks : [])
    .map((t, index) => {
      const weight =
        t?.weight === null || t?.weight === undefined || t?.weight === '' ? null : Number(t.weight)
      return {
        key: String(t.id),
        name: t.name || '',
        weight: Number.isFinite(weight) ? weight : null,
        index,
      }
    })
    .sort((a, b) => {
      if (a.weight !== null && b.weight !== null && a.weight !== b.weight) return a.weight - b.weight
      return a.index - b.index
    })
}
export function sortTaskKeys(keys, order) {
  return [...keys].sort((a, b) => {
    const rankA = order?.has(a) ? order.get(a) : Infinity
    const rankB = order?.has(b) ? order.get(b) : Infinity
    if (rankA !== rankB) return rankA - rankB
    const numA = a !== '' ? Number(a) : NaN,
      numB = b !== '' ? Number(b) : NaN
    if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) return numA - numB
    return a.localeCompare(b)
  })
}
export function parsePingResponse(result, hours = 1, uuid = '') {
  const to = Date.parse(result.to) || Date.now()
  const from = Date.parse(result.from) || to - hours * 3600000
  const ordered = orderTasks(result.tasks)
  const order = new Map(ordered.map((t, i) => [t.key, i]))
  const names = new Map(ordered.map((t) => [t.key, t.name]))
  const grouped = new Map()
  for (const raw of result.records || []) {
    const id = raw.client || uuid,
      time = Date.parse(raw.time)
    if (
      !id ||
      (uuid && id !== uuid) ||
      !Number.isFinite(time) ||
      time < from ||
      time > to ||
      !Number.isFinite(raw.value)
    )
      continue
    if (!grouped.has(id)) grouped.set(id, { records: [], latest: new Map(), order, from, to })
    const node = grouped.get(id)
    const key = String(raw.task_id ?? '')
    node.records.push({ time, value: raw.value, key })
    if (!node.latest.has(key) || node.latest.get(key).time < time)
      node.latest.set(key, { key, time, name: names.get(key) || '', latest: raw.value })
  }
  for (const series of grouped.values()) {
    series.latest = new Map(sortTaskKeys(series.latest.keys(), order).map((k) => [k, series.latest.get(k)]))
    series.summary = bucketPings(series.records, from, to)
  }
  return grouped
}
export function targets(report, series) {
  const entries = new Map(Object.entries(report.ping || {}).map(([key, p]) => [key, { ...p, key }]))
  for (const [key, p] of series?.latest || []) {
    const fallback = entries.get(key)
    entries.set(key, { ...fallback, ...p, name: p.name || fallback?.name || '任务 ' + key })
  }
  const keys = series?.order?.size ? sortTaskKeys(entries.keys(), series.order) : [...entries.keys()]
  const all = keys.map((key) => entries.get(key))
  const carriers = [
    /电信|telecom|\bCT(?:CC)?\b/i,
    /联通|unicom|\bCU(?:CC)?\b/i,
    /移动|china mobile|\bCM(?:CC)?\b/i,
  ].map((re) => all.find((p) => re.test(p.name)))
  const triple = carriers.every(Boolean) && new Set(carriers).size === 3
  return { all, triple, featured: triple ? carriers : all.slice(0, 3) }
}
export function tone(key, value) {
  if (!Number.isFinite(value)) return 'missing'
  const [low, mid, high] = key === 'loss' ? [0, 2, 5] : [80, 150, 220]
  return value <= low ? 'good' : value <= mid ? 'fair' : value <= high ? 'slow' : 'bad'
}
export function pingText(latency, count = 0) {
  return Number.isFinite(latency) && latency >= 0
    ? Math.round(latency) + ' ms'
    : count || latency < 0
      ? '超时'
      : '—'
}
