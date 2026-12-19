// Build a compact offline dot map from Natural Earth. No geographic service is
// called by the dashboard. Each latitude stores runs of land samples.
import { feature } from 'topojson-client'
import { readFileSync, writeFileSync } from 'node:fs'
const read = (path) => JSON.parse(readFileSync('node_modules/' + path + '.json'))
const atlas = read('world-atlas/countries-50m')
const codes = read('country-json/src/country-by-abbreviation')
const ids = new Map(read('country-json/src/country-by-iso-numeric').map((c) => [c.country, c.iso]))
const iso = new Map(codes.map((c) => [ids.get(c.country), c.abbreviation?.toLowerCase()]))
const polygons = (g) => (g.type === 'MultiPolygon' ? g.coordinates : [g.coordinates])
function cuts(poly, y) {
  const xs = []
  for (const ring of poly) {
    for (let i = 1; i < ring.length; i++) {
      const [x0, y0] = ring[i - 1],
        [x1, y1] = ring[i]
      if (y0 > y !== y1 > y) xs.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0))
    }
  }
  return xs.sort((a, b) => a - b)
}
const bandCount = 210
const rows = Array.from({ length: bandCount }, (_, i) => {
  const lat = ((i + 0.5) * 180) / bandCount - 90
  const n = Math.round(bandCount * 2 * Math.cos((lat * Math.PI) / 180))
  return { lat, n, land: new Uint8Array(n) }
})
for (const item of feature(atlas, atlas.objects.land).features) {
  for (const poly of polygons(item.geometry)) {
    const ys = poly[0].map((p) => p[1]),
      max = Math.max(...ys),
      min = Math.min(...ys)
    for (const { lat, n, land } of rows) {
      if (lat < min || lat > max) continue
      const xs = cuts(poly, lat)
      for (let k = 0; k < xs.length; k += 2) {
        const index = (x) => Math.round(((x + 180) * n) / 360)
        land.fill(1, index(xs[k]), index(xs[k + 1]))
      }
    }
  }
}
const runs = rows.map(({ n, land }) => {
  const row = [n]
  let state = 0
  for (let i = 0; i <= n; i++)
    if (state !== (land[i] || 0)) {
      state = 1 - state
      row.push(i)
    }
  return row
})
writeFileSync('src/land.json', JSON.stringify(runs) + '\n')
// Place a representative marker inside the main polygon using a wide
// cross-section close to its middle, keeping detached islands independent.
const regions = {}
for (const item of feature(atlas, atlas.objects.countries).features) {
  const code = iso.get(Number(item.id))
  if (!code || !item.id) continue
  let best = 0
  for (const poly of polygons(item.geometry)) {
    const ys = poly[0].map((p) => p[1]),
      max = Math.max(...ys),
      min = Math.min(...ys)
    for (let j = 1; j < 30; j++) {
      const lat = min + ((max - min) * j) / 30
      const xs = cuts(poly, lat)
      for (let k = 0; k < xs.length; k += 2) {
        const score =
          (xs[k + 1] - xs[k]) * (max - min) * Math.sin((j * Math.PI) / 30) * Math.cos((lat * Math.PI) / 180)
        if (score > best) {
          regions[code] = [+lat.toFixed(2), +((xs[k] + xs[k + 1]) / 2).toFixed(2)]
          best = score
        }
      }
    }
  }
}
Object.assign(regions, {
  bv: [-54.42, 3.35],
  cd: [-3, 23],
  fm: [6.9, 158.2],
  fj: [-17.8, 178],
  gf: [4, -53],
  gp: [16.2, -61.5],
  gg: [49.46, -2.55],
  im: [54.2, -4.5],
  je: [49.21, -2.13],
  kz: [48, 67],
  ly: [27, 17],
  mq: [14.65, -61],
  yt: [-12.8, 45.15],
  mm: [20, 96],
  cg: [-0.7, 15.6],
  re: [-21.1, 55.5],
  lk: [7.8, 80.7],
  sj: [78.7, 16],
  vg: [18.45, -64.6],
  vi: [18.3, -64.9],
  hk: [22.32, 114.17],
  mo: [22.2, 113.55],
  sg: [1.35, 103.82],
  tw: [23.8, 121],
  cn: [35, 105],
  kr: [36.5, 127.8],
  jp: [36, 139],
  au: [-25, 134],
  ru: [59, 93],
  us: [39, -98],
  ca: [55, -105],
  de: [51, 10],
  nl: [52.1, 5.3],
  gb: [53, -2],
  fr: [46.5, 2.5],
  nz: [-41, 174],
  id: [-6.3, 107],
  in: [22, 79],
  my: [3.6, 102],
  br: [-12, -51],
  cl: [-33, -71],
  it: [43, 12],
  es: [40, -4],
  xk: [42.6, 21],
  fi: [63, 26],
  no: [61, 9],
  se: [61, 15],
  vn: [16, 108],
  ph: [14.5, 121],
  ax: [60.2, 20],
  va: [41.9, 12.45],
  mc: [43.73, 7.42],
  gi: [36.14, -5.35],
  to: [-21.15, -175.2],
  tv: [-8.52, 179.2],
  nu: [-19.05, -169.86],
  tk: [-9.2, -171.84],
  cc: [-12.17, 96.85],
  cx: [-10.5, 105.63],
  pn: [-25.07, -130.1],
  nf: [-29.04, 167.96],
  sh: [-15.9, -5.7],
  io: [-7.3, 72.4],
  um: [19.28, 166.62],
  bq: [12.18, -68.27],
  bl: [17.9, -62.83],
  mf: [18.08, -63.07],
  cw: [12.17, -69],
  sx: [18.03, -63.07],
  ss: [7.3, 30],
  ps: [31.9, 35.2],
  tl: [-8.85, 125.7],
  rs: [44, 20.8],
  me: [42.8, 19.4],
})
const missing = read('flag-icons/country').filter((c) => c.iso && !regions[c.code])
console.log(
  'missing:',
  missing.map((c) => c.code),
)
writeFileSync('src/regions.json', JSON.stringify(regions) + '\n')
