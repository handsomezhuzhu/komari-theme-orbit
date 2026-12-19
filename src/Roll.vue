<script setup>
import { ref, computed, watch } from 'vue'
import { bytes, pct } from './metrics'
import { pingText } from './ping'
import { interpolate } from './roll'
const props = defineProps({
  value: Number,
  kind: String,
  large: Boolean,
  total: Number,
  placeholder: { type: String, default: '—' },
})
const displayed = ref(props.value)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
watch(
  () => props.value,
  (target, _, cleanup) => {
    const from = displayed.value
    if (
      ![from, target].every((n) => Number.isFinite(n) && n >= 0) ||
      document.hidden ||
      motion.matches ||
      from === target
    ) {
      displayed.value = target
      return
    }
    const start = performance.now()
    let frame
    function tick(time) {
      if (document.hidden || motion.matches || time - start >= 550) {
        displayed.value = target
        return
      }
      displayed.value = interpolate(from, target, time - start)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    cleanup(() => cancelAnimationFrame(frame))
  },
)
const text = computed(() => {
  const n = displayed.value
  if (!Number.isFinite(n)) return props.placeholder
  switch (props.kind) {
    case 'bytes':
      return bytes(n)
    case 'speed':
      return bytes(n, true)
    case 'cny':
      return '¥' + n.toFixed(2) + ' CNY'
    case 'pct':
      return pct(n)
    case 'load':
      return n.toFixed(2)
    case 'ping':
      return pingText(n)
    default:
      return String(Math.round(n))
  }
})
const parts = computed(() => text.value.split(' '))
</script>
<template>
  <span class="figure" v-if="large"
    >{{ parts[0]
    }}<small v-if="parts[1] || total !== undefined">{{
      (parts[1] ? '\u00a0' + parts[1] : '') + (total !== undefined ? ' / ' + bytes(total) : '')
    }}</small></span
  >
  <span class="figure" v-else>{{ text }}</span>
</template>
<style scoped>
.figure {
  font-variant-numeric: tabular-nums;
}
</style>
