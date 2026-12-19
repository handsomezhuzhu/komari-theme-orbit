export function country(region = '') {
  region = String(region || '').trim()
  if (/^uk$/i.test(region)) return 'gb'
  if (/^[A-Za-z]{2}$/.test(region)) return region.toLowerCase()
  const pair = Array.from(region || '').map((c) => c.codePointAt(0) - 127462)
  return pair.length === 2 && pair.every((v) => v >= 0 && v <= 25)
    ? String.fromCharCode(...pair.map((n) => n + 97))
    : ''
}

export function bytes(value, speed = false) {
  if (!Number.isFinite(value) || value < 0) return '—'
  const exp = Math.min(5, Math.max(0, Math.floor(Math.log2(value || 1) / 10)))
  const n = value / 1024 ** exp
  const number = n.toFixed(!exp || (speed && n >= 100) ? 0 : speed || exp >= 4 ? 2 : 1)
  return (
    (speed ? number : Number(number)) + ' ' + ['B', 'KB', 'MB', 'GB', 'TB', 'PB'][exp] + (speed ? '/s' : '')
  )
}

export function uptime(s) {
  if (!Number.isFinite(s)) return '—'
  const m = Math.floor(s / 60),
    h = Math.floor(m / 60),
    d = Math.floor(h / 24)
  return d ? d + '天 ' + (h % 24) + '时' : h ? h + '时 ' + (m % 60) + '分' : m + '分'
}

export const percent = (v, total) => (total > 0 && Number.isFinite(v) ? (v * 100) / total : null)
export const pct = (v) => (Number.isFinite(v) ? v.toFixed(1) + '%' : '—')
export function usedTraffic(up, down, mode) {
  if (![up, down].every(Number.isFinite)) return null
  return { sum: up + down, up, down, min: Math.min(up, down) }[mode] ?? Math.max(up, down)
}

export function assemble(clients, reports) {
  return Object.entries(clients)
    .map(([id, info]) => {
      const uuid = info.uuid || id
      const r = reports[uuid] || {}
      const live = r.online ? r : {}
      const mem = r.ram_total || info.mem_total
      const disk = r.disk_total || info.disk_total
      const traffic = usedTraffic(
        r.net_total_up,
        r.net_total_down,
        info.traffic_limit > 0 ? info.traffic_limit_type : 'sum',
      )
      return {
        ...info,
        uuid,
        name: info.name || uuid,
        group: info.group || '未分组',
        code: country(info.region),
        online: !!r.online,
        mem,
        disk,
        traffic,
        cpu: live.cpu,
        memory: percent(live.ram, mem),
        storage: percent(live.disk, disk),
        up: live.net_out,
        down: live.net_in,
        uptime: live.uptime,
        report: r,
        pings: Object.values(live.ping || {}),
      }
    })
    .sort(
      (a, b) => (a.weight || 0) - (b.weight || 0) || a.name.localeCompare(b.name, 'zh-CN', { numeric: true }),
    )
}

export function historyPoints(result, uuid) {
  const items = Array.isArray(result.records) ? result.records : result.records?.[uuid] || []
  return items
    .map((r) => ({ ...r, time: Date.parse(r.time) }))
    .filter((r) => Number.isFinite(r.time))
    .sort((a, b) => a.time - b.time)
}
