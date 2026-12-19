<script setup>
import { computed, ref } from 'vue'
import Roll from './Roll.vue'
import { pct } from './metrics'
import { tone, pingText } from './ping'
const props = defineProps({ summary: Object, detail: Boolean, failed: Boolean })
const labels = { latency: '延迟', loss: '丢包' }
const active = ref(null)
const selected = computed(() => props.summary?.bins[active.value])
const stamp = new Intl.DateTimeFormat('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
const day = new Intl.DateTimeFormat('zh-CN', { month: 'numeric', day: 'numeric' })
function info(bin) {
  if (!bin) return ''
  return (
    (bin.to - bin.from >= 3600000 || day.format(bin.from) !== day.format(bin.to)
      ? day.format(bin.from) + ' '
      : '') +
    stamp.format(bin.from) +
    ' – ' +
    (day.format(bin.from) !== day.format(bin.to) ? day.format(bin.to) + ' ' : '') +
    stamp.format(bin.to) +
    ' · ' +
    (bin.count
      ? pingText(bin.latency, bin.count) +
        ' · 丢包 ' +
        pct(bin.loss) +
        ' (' +
        bin.lost +
        '/' +
        bin.count +
        ')'
      : '无样本')
  )
}
function focusBin(index) {
  if (props.detail) active.value = index
}
</script>
<template>
  <div
    class="history"
    :class="{ expanded: detail }"
    :title="
      detail
        ? undefined
        : failed
          ? '探测历史加载失败'
          : summary
            ? '最近 1 小时 · 每格 6 分钟 · 从左到右'
            : '最近 1 小时暂无探测样本'
    "
  >
    <div v-for="(label, key) in labels" :key="key">
      <div class="pair">
        {{ label
        }}<strong
          ><Roll v-if="key === 'loss'" kind="pct" :value="summary?.loss" /><Roll
            v-else
            kind="ping"
            :value="summary?.latency"
            :placeholder="summary?.count ? '超时' : '—'"
        /></strong>
      </div>
      <div class="strip" :aria-label="label + '历史'">
        <i
          v-for="(bin, i) in summary?.bins || 10"
          :key="i"
          :class="[
            bin.count && key === 'latency' && bin.latency === null ? 'bad' : tone(key, bin[key]),
            { active: active === i },
          ]"
          :title="summary ? info(bin) : undefined"
          @pointerenter="focusBin(i)"
          @click="focusBin(i)"
        />
      </div>
    </div>
    <template v-if="detail && summary">
      <input
        type="range"
        aria-label="查看历史时段"
        min="0"
        :max="summary.bins.length - 1"
        :value="active ?? summary.bins.length - 1"
        @input="focusBin(+$event.target.value)"
      />
      <div class="readout" aria-live="polite">{{ info(selected || summary.bins.at(-1)) }}</div>
    </template>
  </div>
</template>
<style scoped>
.history {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  color: var(--muted);
  font-size: 13px;
}
strong {
  color: var(--ink);
  font-weight: 550;
}
.strip {
  display: flex;
  gap: 2px;
  margin-top: 7px;
}
.strip i {
  height: 6px;
  border-radius: 1.5px;
  background: var(--signal, var(--border));
  flex: 1;
}
.strip i:hover,
.strip i.active {
  outline: 1px solid var(--ink);
  outline-offset: 1px;
}
.expanded {
  grid-template-columns: 1fr;
  margin-top: 16px;
  gap: 10px;
}
.expanded .strip i {
  height: 14px;
  cursor: crosshair;
}
input {
  width: 100%;
  margin: 2px 0;
  accent-color: var(--orange);
  cursor: pointer;
}
.readout {
  text-align: center;
  font-size: 12px;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}
</style>
