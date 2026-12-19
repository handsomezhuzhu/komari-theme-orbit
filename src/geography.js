import coords from './regions.json' with { type: 'json' }
const names = new Intl.DisplayNames(['zh-CN'], { type: 'region', style: 'short' })
const labels = { hk: '香港', mo: '澳门', tw: '台湾', xk: '科索沃' }
export const regionName = (code) => labels[code] || (coords[code] ? names.of(code.toUpperCase()) : '未知地区')
export const regionCode = (node) => (Object.hasOwn(coords, node.code) ? node.code : 'unknown')
export function cluster(nodes) {
  const groups = new Map()
  for (const node of nodes) {
    const code = regionCode(node)
    if (!groups.has(code))
      groups.set(code, {
        code,
        name: regionName(code),
        position: coords[code],
        count: 0,
        online: 0,
        up: null,
        down: null,
      })
    const place = groups.get(code)
    place.count++
    if (node.online) {
      place.online++
      for (const key of ['up', 'down']) {
        if (Number.isFinite(node[key])) place[key] = (place[key] ?? 0) + node[key]
      }
    }
  }
  return [...groups.values()]
}
export const rad = Math.PI / 180
export function vector(lat, lon) {
  const y = Math.sin(lat * rad),
    c = Math.cos(lat * rad)
  return [c * Math.sin(lon * rad), y, c * Math.cos(lon * rad)]
}
// Camera faces the densest cluster when the dashboard opens.
export function home(regions) {
  const locations = regions.filter((r) => r.position).map((r) => ({ ...r, v: vector(...r.position) }))
  let best = -1,
    position = [23, 115]
  for (const r of locations) {
    const score = locations.reduce((n, b) => {
      const dot = r.v.reduce((s, p, i) => s + p * b.v[i], 0)
      return n + (dot > 0.66 ? Math.sqrt(b.count) : 0)
    }, 0)
    if (score > best) {
      position = r.position
      best = score
    }
  }
  return [Math.max(-89, position[0] - 13), position[1] + 4]
}
export function camera(lat, lon, cx, cy, radius) {
  const a = Math.cos(lon * rad),
    b = Math.sin(lon * rad),
    c = Math.cos(lat * rad),
    d = Math.sin(lat * rad)
  return ([x, y, z]) => {
    const near = x * b + z * a
    return [cx + radius * (x * a - z * b), cy - radius * (y * c - near * d), near * c + y * d]
  }
}
export const shortest = (degrees) => (((degrees % 360) + 540) % 360) - 180
