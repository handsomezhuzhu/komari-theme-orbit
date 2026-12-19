<script setup>
import { computed } from 'vue'
import { ChevronDown, ChevronUp } from '@lucide/vue'
import Roll from './Roll.vue'
import { bytes, percent, uptime } from './metrics'
import { billing, elapsed } from './summary'
import { targets, tone } from './ping'
import Flag from './Flag.vue'
import PingStrips from './PingStrips.vue'

const props = defineProps({
  node: Object,
  series: Object,
  now: Number,
  hideCost: Boolean,
  pingError: Boolean,
})
const icons = __OS_ICONS__
const system = computed(() => {
  const name = String(props.node.os || '')
    .toLowerCase()
    .replace(/\s/g, '')
  const match = Object.keys(icons).find((key) => name.includes(key))
  return icons[name.includes('windows') ? 'windows11' : name.includes('macos') ? 'apple' : match || 'linux']
})
const bill = computed(() => billing(props.node, props.now))
const probes = computed(() => targets(props.node.report, props.series))
const modes = { sum: '双向合计', max: '取较大值', min: '取较小值', up: '上行', down: '下行' }
const metrics = computed(() => {
  const n = props.node,
    r = n.report
  const limited = n.traffic_limit > 0
  return [
    ['CPU', n.cpu, null, '系统负载 · 1 / 5 / 15 分钟'],
    ['内存', n.memory, { used: n.online ? r.ram : null, total: bytes(n.mem) }],
    ['硬盘', n.storage, { used: n.online ? r.disk : null, total: bytes(n.disk) }],
    [
      '流量',
      limited ? percent(n.traffic, n.traffic_limit) : Number.isFinite(n.traffic) ? 0 : null,
      { used: n.traffic, total: limited ? bytes(n.traffic_limit) : '∞' },
      limited ? modes[n.traffic_limit_type] || '取较大值' : '不限流量 · 双向合计',
    ],
  ]
})
</script>
<template>
  <button type="button" class="node km-node-card" :class="{ offline: !node.online }">
    <div class="node-head">
      <div class="node-name">
        <i class="dot" role="img" :aria-label="node.online ? '在线' : '离线'" /><strong :title="node.name">{{
          node.name
        }}</strong>
      </div>
      <span class="badge" v-if="!node.online">离线</span>
      <img v-if="node.os" width="18" height="18" :src="system" :title="node.os" :alt="node.os" />
      <Flag :code="node.code" />
    </div>
    <div class="resources">
      <div v-for="[label, value, info, hint] in metrics" :key="label" :title="hint">
        <div class="pair">
          {{ label }}<b><Roll kind="pct" :value="value" /></b>
        </div>
        <div class="track">
          <i :style="{ width: Math.max(0, Math.min(100, value || 0)) + '%' }" :class="{ hot: value >= 80 }" />
        </div>
        <div class="data">
          <template v-if="info"><Roll kind="bytes" :value="info.used" /> / {{ info.total }}</template>
          <template v-else-if="node.online"
            ><template v-for="(key, i) in ['load', 'load5', 'load15']" :key="key"
              ><template v-if="i">, </template><Roll kind="load" :value="node.report[key]" /></template
          ></template>
          <template v-else>—</template>
        </div>
      </div>
    </div>
    <div class="lines">
      <div class="row">
        <span>速率</span
        ><template v-if="node.online">
          <span class="up"><ChevronUp :size="14" /><Roll kind="speed" :value="node.up" /></span>
          <span class="down"
            ><ChevronDown :size="14" /><Roll kind="speed" :value="node.down" /></span></template
        ><template v-else>—</template>
      </div>
      <div class="row" v-if="node.online"><span>在线</span>{{ uptime(node.uptime) }}</div>
      <div v-else class="row" :title="node.report.time">
        <span>上次上报</span>{{ elapsed(node.report.time, now) }}
      </div>
      <div class="row" v-if="!hideCost" :title="node.expired_at">
        <span>费用</span>{{ bill.fee }}
        <template v-if="bill.expiry">
          · <b :class="bill.days <= 0 ? 'bad' : bill.days <= 14 ? 'slow' : ''">{{ bill.expiry }}</b></template
        >
      </div>
      <div class="row probes">
        <span :title="probes.triple ? '电信 · 联通 · 移动' : '最近一次探测'">{{
          probes.triple ? '三网' : '探测'
        }}</span>
        <template v-if="node.online && probes.featured.length">
          <template v-for="(p, i) in probes.featured" :key="p.key">
            <template v-if="i"> · </template>
            <b :class="p.latest < 0 ? 'bad' : tone('latency', p.latest)" :title="p.name"
              ><small v-if="!probes.triple">{{ p.name }}</small
              ><Roll kind="ping" :value="p.latest"
            /></b>
          </template>
        </template>
        <template v-else>{{ !node.online ? '—' : pingError ? '历史加载失败' : '暂无数据' }}</template>
      </div>
    </div>
    <PingStrips :summary="series?.summary" :failed="pingError" />
  </button>
</template>
<style scoped>
.node {
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 15px;
  text-align: left;
  color: var(--muted);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 19px 20px;
  overflow: hidden;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.015em;
}
.node:hover {
  border-color: var(--muted);
  transform: translateY(-2px);
}
.node-head {
  display: flex;
  align-items: center;
  gap: 11px;
  color: var(--ink);
}
.node-name {
  margin-right: auto;
}
:global(.dark .node-head img[alt^='Debian']) {
  filter: brightness(1.8);
}
.node-head img {
  flex: none;
}
.dot {
  width: 9px;
  height: 9px;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--green) 12%, transparent);
}
.offline {
  border: 1px dashed color-mix(in srgb, var(--red) 48%, var(--border));
  background: color-mix(in srgb, var(--red) 4%, var(--panel));
}
.offline .dot {
  --green: var(--red);
}
.badge {
  font-size: 11px;
  white-space: nowrap;
  background: color-mix(in srgb, var(--red) 11%, transparent);
  color: var(--red);
  padding: 2px 7px;
  border-radius: 5px;
}
.resources {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px 16px;
}
.track {
  height: 6px;
  background: var(--faint);
  border-radius: 2px;
  margin: 6px 0;
  overflow: hidden;
  mask: repeating-linear-gradient(90deg, #000 0 5px, transparent 5px 6px);
}
.track i {
  display: block;
  height: 100%;
  background: var(--green);
  transition: width 0.45s;
}
.track .hot {
  background: var(--orange);
}
.offline .track i {
  background: var(--muted);
}
.data {
  font-size: 12px;
  overflow-wrap: anywhere;
}
b,
.row {
  color: var(--ink);
  font-weight: 530;
}
.lines {
  display: grid;
  gap: 9px;
}
.row,
.up,
.down,
.probes b {
  display: flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.row {
  font-weight: 480;
  overflow-wrap: anywhere;
}
.row > span:first-child {
  display: flex;
  align-items: center;
  gap: 9px;
  flex: 1;
  color: var(--muted);
  white-space: nowrap;
  margin-right: 4px;
}
.row > span:first-child:after {
  content: '';
  flex: 1;
  border-bottom: 2px dotted var(--faint);
}
.up,
.down {
  gap: 2px;
  white-space: nowrap;
}
.up {
  color: var(--success);
}
.down {
  color: var(--blue);
}
.probes b {
  white-space: nowrap;
}
.probes small {
  overflow: hidden;
  text-overflow: ellipsis;
}
b[class] {
  color: var(--signal, var(--ink));
}
.history {
  margin-top: auto;
}
@media (min-width: 761px) {
  .list .node {
    display: grid;
    grid-template-columns: 1fr 1.1fr;
    gap: 14px 5%;
    align-items: center;
  }
  .list .resources {
    grid-area: 1/2/3/3;
  }
  .list .history {
    grid-column: 1/-1;
  }
}
@media (min-width: 1100px) {
  .list .node {
    grid-template-columns: 1fr 1.2fr 1fr;
    gap: 14px 4%;
  }
  .list .lines {
    grid-area: 1/3/3/4;
  }
  .list .history {
    grid-area: 2/1;
  }
}
@media (max-width: 1160px) {
  .node {
    padding: 16px;
    gap: 13px;
  }
}
@media (max-width: 370px), (min-width: 1001px) and (max-width: 1100px) {
  .node {
    font-size: 12px;
    padding: 15px 12px;
  }
  .data {
    font-size: 11px;
  }
  .resources {
    gap: 10px;
  }
}
@media (max-width: 760px) {
  .list .node {
    padding: 12px;
    gap: 9px;
  }
  .list .lines {
    gap: 5px;
  }
}
</style>
