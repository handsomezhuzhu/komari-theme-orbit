<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { X, Clock3 } from '@lucide/vue'
import { loadHistory } from './api'
import { bytes, percent, pct, uptime } from './metrics'
import Flag from './Flag.vue'
import FilterMenu from './FilterMenu.vue'
const ranges = [1, 6, 24, 168].map((value) => ({ value, name: value === 168 ? '7 天' : value + ' 小时' }))

const props = defineProps({ node: Object, error: String })
defineEmits(['close'])
const dialog = ref(null),
  range = ref(1),
  points = ref([]),
  state = ref(''),
  metric = ref('cpu'),
  hover = ref(null)
onMounted(() => dialog.value.showModal())
let seq = 0
async function load() {
  const id = ++seq
  state.value = '正在加载…'
  hover.value = null
  try {
    const data = await loadHistory(props.node.uuid, range.value)
    if (id !== seq) return
    points.value = data
    state.value = data.length ? '' : '该时段暂无采样'
  } catch {
    if (id === seq) state.value = '历史数据加载失败'
  }
}
watch(range, load, { immediate: true })
const options = { cpu: 'CPU', ram: '内存', net_out: '上传', net_in: '下载' }
const isRate = computed(() => metric.value.startsWith('net_'))
const series = computed(() =>
  points.value
    .map((r) => ({
      time: r.time,
      value: metric.value === 'ram' ? percent(r.ram, r.ram_total || props.node.mem) : r[metric.value],
    }))
    .filter((p) => Number.isFinite(p.value)),
)
const max = computed(() => (isRate.value ? Math.max(1, ...series.value.map((p) => p.value)) * 1.08 : 100))
const coords = computed(() => {
  const data = series.value
  if (!data.length) return []
  const span = data.at(-1).time - data[0].time
  return data.map((p) => ({
    ...p,
    x: span ? ((p.time - data[0].time) / span) * 600 : 300,
    y: 145 - (p.value / max.value) * 140,
  }))
})
const path = computed(() => coords.value.map((p) => p.x + ',' + p.y).join(' '))
const active = computed(() => coords.value[hover.value] || coords.value.at(-1))
function chooseMetric(key) {
  metric.value = key
  hover.value = null
}
function inspect(e) {
  const bounds = e.currentTarget.getBoundingClientRect()
  const x = ((e.clientX - bounds.left) * 600) / bounds.width
  hover.value = coords.value.reduce(
    (best, p, i, arr) => (Math.abs(p.x - x) < Math.abs(arr[best].x - x) ? i : best),
    0,
  )
}
function time(t) {
  const date = new Date(t)
  const days =
    range.value >= 24 ||
    new Date(coords.value[0].time).toDateString() !== new Date(coords.value.at(-1).time).toDateString()
  const prefix = days ? date.getMonth() + 1 + '/' + date.getDate() + ' ' : ''
  return prefix + date.toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })
}
</script>
<template>
  <dialog ref="dialog" @close="$emit('close')" @click.self="dialog.close()" :aria-label="node.name + ' 详情'">
    <article>
      <header class="pair">
        <div class="node-name">
          <Flag :code="node.code" /><strong>{{ node.name }}</strong>
        </div>
        <button class="field" aria-label="关闭详情" @click="dialog.close()"><X :size="18" /></button>
      </header>
      <div class="subtitle">
        <Clock3 :size="14" />
        {{ error ? '数据已暂停更新' : node.online ? '在线 · ' + uptime(node.uptime) : '离线' }}　/　{{
          node.group
        }}
      </div>
      <p v-if="node.public_remark">{{ node.public_remark }}</p>
      <dl>
        <dt>处理器</dt>
        <dd>{{ node.cpu_name || '—' }} · {{ node.cpu_cores || '—' }} 核</dd>
        <dt>操作系统</dt>
        <dd>{{ node.os || '—' }} {{ node.arch }}</dd>
        <dt>内存</dt>
        <dd>{{ bytes(node.report.ram) }} / {{ bytes(node.mem) }}</dd>
        <dt>磁盘</dt>
        <dd>{{ bytes(node.report.disk) }} / {{ bytes(node.disk) }}</dd>
        <dt>累计上传 / 下载</dt>
        <dd>{{ bytes(node.report.net_total_up) }} / {{ bytes(node.report.net_total_down) }}</dd>
      </dl>
      <div class="pair">
        <h3>历史趋势</h3>
        <FilterMenu kind="range" label="时间范围" :options="ranges" v-model="range" />
      </div>
      <div class="switch charts">
        <button
          v-for="(label, key) in options"
          :key="key"
          @click="chooseMetric(key)"
          :aria-pressed="key === metric"
        >
          {{ label }}
        </button>
      </div>
      <div class="chart" v-if="!state && active">
        <div class="pair">
          <span>{{ time(active.time) }}</span><strong>{{
            isRate ? bytes(active.value, true) : pct(active.value)
          }}</strong>
        </div>
        <svg
          viewBox="0 0 600 150"
          preserveAspectRatio="none"
          @pointermove="inspect"
          @pointerleave="hover = null"
        >
          <path d="M0 5h600 M0 75h600 M0 145h600" stroke="var(--border)" fill="none" />
          <polygon :points="'0,145 ' + path + ' 600,145'" fill="var(--orange)" opacity=".09" />
          <polyline
            :points="path"
            fill="none"
            stroke="var(--orange)"
            stroke-width="2"
            vector-effect="non-scaling-stroke"
          />
          <path :d="'M' + active.x + ' 0v145'" stroke="currentColor" stroke-dasharray="3 4" />
          <circle :cx="active.x" :cy="active.y" r="4" fill="var(--orange)" />
        </svg>
        <div class="pair">
          <span>{{ time(coords[0].time) }}</span><span>{{ time(coords.at(-1).time) }}</span>
        </div>
      </div>
      <div v-else class="empty">
        {{ state || '暂无采样' }}<button v-if="state.includes('失败')" @click="load">重试</button>
      </div>
      <template v-if="node.pings.length">
        <h3>网络监测</h3>
        <div class="ping-row"><span>探测目标</span><span>延迟</span><span>丢包率</span></div>
        <div class="ping-row" v-for="(p, i) in node.pings" :key="i">
          <span>{{ p.name }}</span><span>{{ p.latest >= 0 ? p.latest + ' ms' : '超时' }}</span
          ><span>{{ pct(p.loss) }}</span>
        </div>
      </template>
    </article>
  </dialog>
</template>
