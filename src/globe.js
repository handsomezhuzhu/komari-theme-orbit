import { asciiSphere, lettering } from './ascii'
import { camera, vector } from './geography'

const tau = Math.PI * 2
function disc(ctx, x, y, r, fill, stroke, width = 1) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  if (fill) {
    ctx.fillStyle = fill
    ctx.fill()
  }
  if (stroke) {
    ctx.lineWidth = width
    ctx.strokeStyle = stroke
    ctx.stroke()
  }
}

function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  disc(ctx, x, y, r, g)
}

function arc(ctx, from, to, project, phase, index) {
  const delta = from.map((p, i) => to[i] - p)
  const distance = Math.hypot(...delta)
  if (distance < 0.18 || distance > 1.97) return
  let drawing = false
  let head
  const progress = (phase + index * 0.367) % 1
  ctx.beginPath()
  for (let i = 0; i <= 72; i++) {
    const t = i / 72
    const point = from.map((p, k) => p + t * delta[k])
    const factor = (1 + Math.sin(Math.PI * t) * Math.min(0.27, 0.215 * distance)) / Math.hypot(...point)
    const [x, y, z] = project(point.map((p) => p * factor))
    if (z < 0 && factor ** 2 - z ** 2 < 1) {
      drawing = false
      continue
    }
    if (!drawing) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
    drawing = true
    if (i === Math.round(progress * 72)) head = [x, y]
  }
  ctx.setLineDash([3, 3])
  ctx.strokeStyle = '#ff9e52b8'
  ctx.lineWidth = 1.05
  ctx.stroke()
  ctx.setLineDash([])
  if (head) {
    glow(ctx, ...head, 7, '#ff8a3077')
    disc(ctx, ...head, 2, '#ff8931')
  }
}

function layout(points, w, h, small) {
  const boxes = []
  const labels = []
  const gap = small ? 12 : 20
  for (const p of points) {
    const name = p.name.length > 5 ? p.code.toUpperCase() : p.name
    const width = (small ? 34 : 40) + name.length * (small ? 11 : 12) + (p.count > 1 ? 22 : 0)
    const height = small ? 24 : 27
    const sign = p.x > w / 2 ? 1 : -1
    // Try the outer side of the point before trying the crowded center.
    let best,
      cost = Infinity
    for (const side of [sign, -sign]) {
      for (const shift of [-1, 1, 0, -2, 2, -3, 3]) {
        const x = p.x + side * gap - (side < 0 ? width : 0)
        const y = p.y + shift * (height + 5) - height / 2
        if (x < 4 || x + width > w - 4 || y < 6 || y + height > h - 6) continue
        if (y + height > h - 57 && x + width > w - 100) continue
        if (y < 78 && x + width > w - 210) continue
        if (
          boxes.some(
            (b) =>
              x < b.x + b.width + 5 && x + width + 5 > b.x && y < b.y + b.height + 5 && y + height + 5 > b.y,
          )
        )
          continue
        const overlaps = points.some(
          (o) => o !== p && o.x > x - 10 && o.x < x + width + 10 && o.y > y - 12 && o.y < y + height + 12,
        )
        const score = (side === sign ? 0 : 8) + (shift === 0 ? 5 : Math.abs(shift) * 3) + (overlaps ? 100 : 0)
        if (score < cost) {
          best = { x, y, width, height, side }
          cost = score
        }
      }
    }
    if (!best || (cost >= 100 && labels.length)) continue
    boxes.push(best)
    labels.push({ ...p, box: best, name })
    if (labels.length === (small ? 5 : 9)) break
  }
  return labels
}

// Keep a separate layer for static geography while the marker pulses animate.
const layers = new WeakMap()
export function draw(ctx, w, h, latitude, longitude, regions, selected, phase, small, dark, rotation) {
  const cx = w * 0.515,
    cy = h * 0.622,
    r = Math.min(w * 0.394, h * 0.512)
  ctx.clearRect(0, 0, w, h)
  const project = camera(latitude, longitude, cx, cy, r)
  const key = [w, h, ctx.canvas.width, latitude, longitude, dark, document.fonts.status].join(',')
  let layer = layers.get(ctx)
  if (!layer) {
    layer = { canvas: document.createElement('canvas') }
    layers.set(ctx, layer)
  }
  if (layer.key !== key) {
    const el = layer.canvas
    if (el.width !== ctx.canvas.width || el.height !== ctx.canvas.height) {
      el.width = ctx.canvas.width
      el.height = ctx.canvas.height
    }
    const base = el.getContext('2d')
    base.setTransform(ctx.getTransform())
    base.clearRect(0, 0, w, h)
    asciiSphere(base, w, h, cx, cy, r, project, dark)
    layer.key = key
  }
  lettering(ctx, cx, cy, r, rotation - (longitude * Math.PI) / 180, regions, small, dark)
  ctx.drawImage(layer.canvas, 0, 0, w, h)
  const all = regions
    .filter((p) => p.position)
    .map((p) => {
      const v = vector(...p.position)
      const [x, y, z] = project(v)
      return { ...p, x, y, z, v, active: p.code === selected }
    })
  const visible = all
    .filter((p) => p.z > 0.035 && p.y > 2 && p.y < h - 6)
    .sort(
      (a, b) =>
        Number(b.active) - Number(a.active) || b.count - a.count || Math.floor(b.z * 3) - Math.floor(a.z * 3),
    )
  const origin = visible.find((p) => p.online)
  if (origin) {
    const destinations = []
    for (const p of all) {
      if (!p.online || p === origin || destinations.length >= 8) continue
      // Limit overlapping lines when several markers share a distant coastline.
      if (p.z < 0.22 && destinations.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < r * 0.22)) continue
      destinations.push(p)
    }
    destinations.forEach((p, i) => arc(ctx, origin.v, p.v, project, phase, i))
  }
  const labels = layout(visible, w, h, small)
  for (const { box: b, x, y } of labels) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(b.side === 1 ? b.x : b.x + b.width, b.y + b.height / 2)
    ctx.strokeStyle = dark ? '#f4f2e6aa' : '#463222a0'
    ctx.lineWidth = 0.85
    ctx.stroke()
  }
  for (const p of visible) {
    const { x, y } = p
    const color = p.online === p.count ? '#ff8329' : p.online ? '#ffc452' : '#ff5555'
    const size = p.active ? 6 : 4
    const wave = (phase * 2 + p.x / w) % 1
    ctx.globalAlpha = (1 - wave) * 0.95
    disc(ctx, x, y, 5 + wave * 17, null, color, 1.4)
    ctx.globalAlpha = 1
    glow(ctx, x, y, 16, color + 'c0')
    const span = size + 3 + Math.sin(phase * tau)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.55
    ctx.beginPath()
    ctx.moveTo(x - span, y)
    ctx.lineTo(x + span, y)
    ctx.moveTo(x, y - span)
    ctx.lineTo(x, y + span)
    ctx.stroke()
    ctx.fillStyle = '#fff5d7'
    ctx.fillRect(x - 1.4, y - 1.4, 2.8, 2.8)
  }
  return { labels, visible, r }
}
