import land from './land.json'
import { vector } from './geography'

// Each row stores alternating coastlines. Sample it at the size of a glyph,
// not the pixel size of the canvas, so the characters survive a resize.
function landAt(lat, lon) {
  const [count, ...edges] = land[Math.floor(((lat + 90) * land.length) / 180)]
  const x = ((lon + 180) * count) / 360
  for (let i = 0; i < edges.length; i += 2) {
    if (x < edges[i]) return false
    if (x < edges[i + 1]) return true
  }
  return false
}
const tau = Math.PI * 2
// Drawing transformed text per sample forces the browser to rasterize
// thousands of font sizes. Keep a single high-resolution ASCII glyph sheet.
const tile = 32
let atlas, inkAtlas
export function prepareGlyphs() {
  atlas = document.createElement('canvas')
  atlas.width = tile * 16
  atlas.height = tile * 8
  const pen = atlas.getContext('2d')
  pen.fillStyle = '#faf9ef'
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  pen.font = '26px "IBM Plex Mono", monospace'
  for (let code = 33; code < 127; code++) {
    pen.fillText(String.fromCharCode(code), ((code % 16) + 0.5) * tile, (Math.floor(code / 16) + 0.5) * tile)
  }
  inkAtlas = document.createElement('canvas')
  inkAtlas.width = atlas.width
  inkAtlas.height = atlas.height
  const ink = inkAtlas.getContext('2d')
  ink.drawImage(atlas, 0, 0)
  ink.globalCompositeOperation = 'source-in'
  ink.fillStyle = '#1b1a18'
  ink.fillRect(0, 0, atlas.width, atlas.height)
}
function stamp(ctx, char, size, x, y, dark) {
  const code = char.charCodeAt(0),
    side = (tile * size) / 26
  ctx.drawImage(
    dark ? atlas : inkAtlas,
    (code % 16) * tile,
    Math.floor(code / 16) * tile,
    tile,
    tile,
    x - side / 2,
    y - side / 2,
    side,
    side,
  )
}
const solid = '0@#%8KMX$HNW9&'
const middle = 'a1xo*+=s7x+v<>/'
const water = '.:...-...:..+....'
const rings = [
  'KOMARI MONITOR   //   SYSTEM STATUS   +   ',
  'ORBIT   /   NETWORK   /   ',
  '+   .   .   .   /   .   .   .   ',
]

function mesh(radius, fontSize) {
  const points = []
  const rows = Math.round((Math.PI * radius) / (fontSize * 0.96))
  for (let i = 0; i < rows; i++) {
    const lat = ((i + 0.5) * 180) / rows - 90
    const count = Math.round((tau * radius * Math.cos((lat * Math.PI) / 180)) / (fontSize * 0.64))
    for (let j = 0; j < count; j++) {
      const lon = ((j + 0.5) * 360) / count - 180
      const seed = Math.floor(Math.abs(Math.sin((i + 12) * 174.17 + j * 219.3) * 100003))
      const isLand = landAt(lat, lon)
      const chars = isLand ? (seed % 4 === 0 ? middle : solid) : water
      points.push({
        v: vector(lat, lon),
        t: vector(0, lon + 90),
        isLand,
        char: chars[seed % chars.length],
        light: seed % 7,
      })
    }
  }
  return points
}

export function lettering(ctx, cx, cy, radius, angle, regions, small, dark) {
  if (!atlas) prepareGlyphs()
  ctx.save()
  ctx.translate(cx, cy)
  const codes = regions
    .filter((r) => r.position)
    .map((r) => r.code.toUpperCase() + ' ' + (r.online ? 'ONLINE' : 'OFFLINE'))
    .join('   /   ')
  const phrase = codes ? codes + '   /   ' : rings[1]
  for (let k = 0; k < 3; k++) {
    const r = radius + (small ? 13 : 19) + k * (small ? 14 : 19)
    const size = small ? 9 : 11.5
    const count = Math.floor((tau * r) / (size * 0.66))
    const text = k === 1 ? phrase : rings[k]
    ctx.save()
    ctx.rotate(angle * (k === 1 ? -1 : 1) + k * 2.45)
    ctx.font = size + 'px "IBM Plex Mono", monospace'
    for (let i = 0; i < count; i++) {
      const ch = text[i % text.length]
      if (ch !== ' ') {
        ctx.globalAlpha = [0.8, 0.57, 0.35][k]
        if (ch === '+' && k === 0) {
          ctx.fillStyle = '#ff8535'
          ctx.fillRect(-4, -r - 0.7, 8, 1.4)
          ctx.fillRect(-0.7, -r - 4, 1.4, 8)
        } else stamp(ctx, ch, size, 0, -r, dark)
      }
      ctx.rotate(tau / count)
    }
    ctx.restore()
  }
  ctx.restore()
}
const cache = new WeakMap()
export function asciiSphere(ctx, w, h, cx, cy, r, project, dark) {
  if (!atlas) prepareGlyphs()
  const small = w < 465
  const fontSize = Math.min(12, Math.max(small ? 8 : 10, r * 0.048))
  const key = [r, fontSize].join()
  if (cache.get(ctx)?.key !== key) cache.set(ctx, { key, points: mesh(r, fontSize) })
  ctx.save()
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.save()
  ctx.translate(cx, cy)
  ctx.beginPath()
  ctx.arc(0, 0, r + 3, 0, tau)
  ctx.setLineDash([1, 4])
  ctx.strokeStyle = dark ? '#ebeae662' : '#29272270'
  ctx.stroke()
  ctx.restore()

  ctx.font = fontSize + 'px "IBM Plex Mono", monospace'
  const scale = ctx.getTransform().a
  for (const p of cache.get(ctx).points) {
    const [x, y, z] = project(p.v)
    if (z < 0.14 || y > h + fontSize || y < -fontSize) continue
    // The tangent follows the parallels and the glyph area foreshortens
    // towards the limb. Each glyph stays attached to a geographic position.
    const [tx, ty] = project(p.t)
    const dx = (tx - cx) / r,
      dy = (ty - cy) / r
    const length = Math.hypot(dx, dy) || 1
    const sx = Math.max(0.5, length),
      sy = Math.max(0.45, z / length)
    const a = (dx * scale) / length,
      b = (dy * scale) / length
    ctx.setTransform(a * sx, b * sx, -b * sy, a * sy, x * scale, y * scale)
    const light = 0.38 + 0.42 * z + (0.18 * (cy - y)) / r + (0.11 * (cx - x)) / r
    ctx.globalAlpha = Math.min(
      1,
      (p.isLand ? light * (0.78 + p.light * 0.056) : 0.24 + p.light * 0.028) * Math.min(1, 2.8 * z),
    )
    stamp(ctx, p.char, fontSize, 0, 0, dark)
  }
  ctx.restore()
}
