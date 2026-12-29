<script setup>
import { computed, ref, shallowRef, watch } from 'vue'
import { loadPings } from './api'
import { bucketPings, pingText, sortTaskKeys } from './ping'
import { pct } from './metrics'
import PingStrips from './PingStrips.vue'
const props = defineProps({ uuid: String, hours: Number, recent: Object, failed: Boolean })
const fetched = shallowRef(null),
  state = ref(''),
  target = ref(null)
let request = 0
async function load() {
  const id = ++request
  target.value = null
  state.value = ''
  fetched.value = null
  if (props.hours === 1) return
  state.value = '正在加载…'
  try {
    const result = await loadPings(props.uuid, props.hours)
    if (id !== request) return
    fetched.value = result.get(props.uuid)
    state.value = ''
  } catch {
    if (id === request) state.value = '探测历史加载失败'
  }
}
watch(() => [props.hours, props.uuid], load, { immediate: true })
const data = computed(() => (props.hours === 1 ? props.recent : fetched.value))
const rows = computed(() => {
  const series = data.value
  if (!series) return []
  const { records, from, to, latest, order } = series
  const byTask = new Map()
  for (const record of records) {
    if (!byTask.has(record.key)) byTask.set(record.key, [])
    byTask.get(record.key).push(record)
  }
  const segments = props.hours === 1 ? 10 : props.hours === 6 ? 12 : props.hours === 24 ? 24 : 28
  const row = (key, name, items) => ({ key, name, stats: bucketPings(items, from, to, segments) })
  return [
    row(null, '全部目标', records),
    ...sortTaskKeys(byTask.keys(), order).map((key) =>
      row(key, latest.get(key).name || '任务 ' + key, byTask.get(key)),
    ),
  ]
})
const picked = computed(() => rows.value.find((r) => r.key === target.value) || rows.value[0])
</script>
<template>
  <h3>延迟与丢包历史</h3>
  <p v-if="state">{{ state }} <button v-if="state.includes('失败')" @click="load">重试</button></p>
  <p v-else-if="!picked">{{ failed && hours === 1 ? '探测历史加载失败' : '该时段暂无探测样本' }}</p>
  <template v-else>
    <div class="ping-row"><span>探测目标</span><span>平均延迟</span><span>丢包率</span></div>
    <button
      class="ping-row"
      v-for="r in rows"
      :key="r.key"
      :aria-pressed="r === picked"
      @click="target = r.key"
    >
      <span :title="r.name">{{ r.name }}</span><span>{{ pingText(r.stats.latency, r.stats.count) }}</span
      ><span>{{ pct(r.stats.loss) }}</span>
    </button>
    <PingStrips detail :summary="picked.stats" :key="hours + '-' + picked.key" />
    <p>
      由左至右为从早到晚，每格
      {{
        hours >= 24
          ? hours / picked.stats.bins.length + ' 小时'
          : (hours * 60) / picked.stats.bins.length + ' 分钟'
      }}，灰色表示无样本。{{ hours > 1 ? '长时段按接口返回的采样记录计算。' : '' }}
    </p>
  </template>
</template>
<style scoped>
.ping-row {
  width: 100%;
  padding: 3px 9px;
  text-align: left;
  border-radius: 6px;
  font-variant-numeric: tabular-nums;
}
h3 + .ping-row {
  margin-top: 8px;
}
button:hover,
button[aria-pressed='true'] {
  background: var(--faint);
}
button[aria-pressed='true'] span:first-child {
  font-weight: 640;
}
p {
  font-size: 12px;
  line-height: 1.6;
  margin: 12px 0 0;
}
</style>
