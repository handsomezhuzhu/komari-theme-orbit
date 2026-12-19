<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted, watch } from 'vue'
import { Pause, Play } from '@lucide/vue'
import { draw } from './globe'
import { prepareGlyphs } from './ascii'
import { home, shortest, regionName } from './geography'
import { bytes } from './metrics'

const props = defineProps({ regions: Array, selected: String, motion: Boolean, dark: Boolean })
const emit = defineEmits(['select'])
const panel = ref(),
  canvas = ref(),
  labels = shallowRef([]),
  manual = ref(null)
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const running = computed(() => manual.value ?? (props.motion && !reduced))
const count = computed(() => props.regions.filter((r) => r.position).length)
let width = 0,
  height = 0,
  ctx,
  observer,
  intersection,
  frame,
  visible = true
let lat = 12,
  lon = 119,
  phase = 0,
  rotation = 0,
  lastFrame = 0,
  pan = 0,
  drag = null,
  hover = false,
  scene,
  tween
let placed = false
function render() {
  if (!width || !height || !ctx) return
  scene = draw(
    ctx,
    width,
    height,
    lat,
    lon,
    props.regions,
    props.selected,
    phase,
    width < 465,
    props.dark,
    rotation,
  )
  labels.value = scene.labels
}
function resize() {
  const scale = Math.min(2, Math.max(1.5, devicePixelRatio))
  width = panel.value.clientWidth
  height = panel.value.clientHeight
  canvas.value.width = width * scale
  canvas.value.height = height * scale
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  render()
}
function wake() {
  if (!frame && visible && (tween || (running.value && !drag))) frame = requestAnimationFrame(tick)
}
function tick(now) {
  frame = null
  if (!visible) return
  if (now - lastFrame < 40) {
    wake()
    return
  }
  const dt = Math.min((now - lastFrame) / 1000, 0.07)
  lastFrame = now
  if (tween) {
    const t = Math.min(1, (now - tween.time) / 750)
    const u = t * t * (3 - 2 * t)
    lat = tween.startLat + tween.dy * u
    lon = tween.startLon + tween.dx * u
    if (t === 1) tween = null
  } else if (running.value && !drag && !hover && !props.selected) {
    const prev = pan
    pan += dt * 0.085
    lon += 18 * (Math.sin(pan) - Math.sin(prev))
  }
  if (running.value) {
    phase = (phase + dt * 0.22) % 1
    rotation = (rotation + dt * 0.073) % (2 * Math.PI)
  }
  render()
  wake()
}
function flyTo(position) {
  if (!position) return
  const [targetLat, targetLon] = position
  const dy = targetLat - lat,
    dx = shortest(targetLon - lon)
  pan = 0
  if (reduced || !placed) {
    lat = targetLat
    lon = targetLon
    tween = null
    render()
  } else {
    tween = { startLat: lat, startLon: lon, dy, dx, time: performance.now() }
    wake()
  }
}
watch(
  () => props.regions,
  (list) => {
    if (!placed && count.value) {
      flyTo(home(list))
      placed = true
    }
    render()
  },
  { immediate: true },
)
watch(
  () => props.selected,
  (code) => {
    const position = props.regions.find((r) => r.code === code)?.position
    flyTo(position ? [Math.max(-89, position[0] - 13), position[1]] : home(props.regions))
  },
)
watch(running, wake)
watch(() => props.dark, render)
function toggle() {
  manual.value = !running.value
}
function select(code) {
  emit('select', props.selected === code ? '' : code)
}
function start(e) {
  if (e.button !== 0 || drag) return
  e.currentTarget.setPointerCapture(e.pointerId)
  tween = null
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, lat, lon, moved: false }
}
function move(e) {
  if (!drag || drag.id !== e.pointerId) return
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  if (!drag.moved && Math.hypot(dx, dy) < 4) return
  drag.moved = true
  lon = drag.lon - (dx * 60) / scene.r
  lat = Math.min(89, Math.max(-89, drag.lat + (dy * 60) / scene.r))
  pan = 0
  render()
}
function end(e) {
  if (!drag || drag.id !== e.pointerId) return
  if (!drag.moved && e.type === 'pointerup') {
    const box = canvas.value.getBoundingClientRect()
    let distance = 15,
      code = ''
    for (const p of scene.visible) {
      const d = Math.hypot(p.x + box.left - e.clientX, p.y + box.top - e.clientY)
      if (d < distance) {
        distance = d
        code = p.code
      }
    }
    if (code) select(code)
  }
  drag = null
  wake()
}
onMounted(() => {
  ctx = canvas.value.getContext('2d')
  document.fonts
    .load('12px "IBM Plex Mono"')
    .then(() => {
      if (!canvas.value) return
      prepareGlyphs()
      resize()
    })
    .catch(() => {})
  resize()
  observer = new ResizeObserver(resize)
  observer.observe(panel.value)
  intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    wake()
  })
  intersection.observe(panel.value)
  wake()
})
onUnmounted(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  intersection?.disconnect()
})
</script>
<template>
  <section
    class="globe"
    ref="panel"
    aria-label="节点地理分布"
    @pointerenter="hover = true"
    @pointerleave="hover = false"
  >
    <canvas
      ref="canvas"
      aria-hidden="true"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="end"
      @lostpointercapture="end"
    />
    <button
      v-for="p in labels"
      :key="p.code"
      class="marker"
      :class="{ active: p.active, offline: !p.online }"
      :style="{
        left: p.box.x + 'px',
        top: p.box.y + 'px',
        width: p.box.width + 'px',
        height: p.box.height + 'px',
      }"
      :aria-label="'筛选' + regionName(p.code) + '节点'"
      :aria-pressed="p.active"
      @click="select(p.code)"
    >
      <span class="code">{{ p.code.toUpperCase() }}</span>{{ p.name
      }}<span v-if="p.count > 1">{{ p.count }}</span>
      <span
        class="bubble"
        :class="{ below: p.box.y < 140 }"
        :style="{
          left: Math.max(6 - p.box.x, Math.min(width - p.box.x - 198, (p.box.width - 192) / 2)) + 'px',
        }"
      >
        <b>{{ regionName(p.code) }} · {{ p.online }} / {{ p.count }} 在线</b>
        <span>↑ {{ bytes(p.up, true) }}　↓ {{ bytes(p.down, true) }}</span>
      </span>
    </button>
    <button
      class="glass play"
      :title="running ? '暂停地球动画' : '播放地球动画'"
      :aria-label="running ? '暂停地球动画' : '播放地球动画'"
      @click="toggle"
    >
      <component :is="running ? Pause : Play" :size="14" fill="currentColor" />
    </button>
  </section>
</template>
<style scoped>
.globe {
  position: absolute;
  inset: 0 0 0 50%;
  overflow: hidden;
  isolation: isolate;

  color: #fff;
}
.globe::before {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(circle, #91857870 0.75px, transparent 1px) 0 0/10px 10px;
  mask-image: radial-gradient(ellipse 48% 49% at 52% 51%, transparent 44%, #000 74%, transparent 100%);
}
canvas {
  mask-image:
    linear-gradient(to bottom, transparent 0%, black 8%, black 77%, transparent 100%),
    linear-gradient(to right, transparent, black 9%, black 91%, transparent);
  mask-composite: intersect;

  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
}
canvas:active {
  cursor: grabbing;
}
.marker {
  position: absolute;
  gap: 6px;
  z-index: 1;
  background: #1b1b1aee;
  backdrop-filter: blur(5px);
  box-shadow: 0 3px 10px #0003;
  border: 1px solid #ffffff38;
  border-radius: 5px;
  color: white;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
}
.marker .code {
  font: 11px var(--mono);
  color: #ff9d52;
}
.marker:hover,
.marker.active {
  transform: translateY(-2px);
  border-color: #ff8d40;
  background: #432717;
}
.marker.offline {
  border-color: #f55;
}
.marker > span {
  font: 11px var(--mono);
  color: #ffa457;
}
.marker .bubble {
  position: absolute;
  display: none;
  pointer-events: none;
  bottom: calc(100% + 8px);
  padding: 9px 12px;
  border: 1px solid #ffffff38;
  border-radius: 8px;
  box-shadow: 0 6px 22px #0005;
  background: #191a1bf5;
  width: 192px;
  color: #eaeae8;
  font:
    11px Inter,
    sans-serif;
  line-height: 1.7;
  text-align: left;
}
.bubble b {
  display: block;
  font-size: 12px;
  font-weight: 550;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bubble span {
  color: #ffc298;
}
@media (prefers-reduced-motion: no-preference) {
  .marker .bubble {
    animation: reveal 0.22s ease-out;
  }
  @keyframes reveal {
    from {
      opacity: 0;
      transform: translateY(5px);
    }
  }
}
.marker .bubble.below {
  bottom: auto;
  top: calc(100% + 8px);
}
.marker:is(:hover, :focus-visible) {
  z-index: 3;
}
@media (hover: hover) {
  .marker:hover .bubble {
    display: block;
  }
}
.marker:focus-visible .bubble {
  display: block;
}
.play {
  position: absolute;
  bottom: 24px;
  height: 32px;
  z-index: 2;
}
.play {
  right: var(--edge);
  width: 32px;
}
@media (max-width: 760px) {
  .globe {
    inset: auto 0 0;
    height: var(--art);
  }
  .play {
    bottom: 12px;
  }
}
@media (max-width: 930px) {
  .marker {
    font-size: 11px;
    gap: 4px;
  }
  .marker .code {
    font-size: 10px;
  }
}
</style>
