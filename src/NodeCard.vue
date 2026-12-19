<script setup>
import { computed } from 'vue'
import { ArrowDown, ArrowUp, ArrowUpRight, Clock3, Cpu, HardDrive, MemoryStick, Radio } from '@lucide/vue'
import { bytes, pct, percent, uptime } from './metrics'
import Flag from './Flag.vue'

const props = defineProps({ node: Object, tab: String })
const metrics = computed(() => [
  ['CPU', Cpu, props.node.cpu],
  ['内存', MemoryStick, props.node.memory],
  ['磁盘', HardDrive, props.node.storage],
])
const methodNames = { up: '上行', down: '下行', sum: '双向合计', min: '较小值', max: '较大值' }
</script>

<template>
  <button type="button" class="node km-node-card" :class="[tab, { offline: !node.online }]">
    <div class="node-head">
      <div class="node-name">
        <Flag :code="node.code" /><strong>{{ node.name }}</strong>
      </div>
      <span class="status"><i class="dot"></i>{{ node.online ? '在线' : '离线' }}</span>
      <ArrowUpRight class="open-arrow" :size="17" />
    </div>
    <div class="spec">
      <span>{{ node.os || '未知系统' }}</span><b>/</b> <span>{{ node.cpu_cores || '—' }} 核</span><b>/</b
      ><span>{{ bytes(node.mem) }}</span
      ><b>/</b><span>{{ bytes(node.disk) }}</span>
    </div>
    <div v-if="tab === 'nodes'" class="resources">
      <div v-for="[label, icon, value] in metrics" :key="label" class="meter">
        <div class="metric">
          <component :is="icon" :size="14" />{{ label }}<span>{{ pct(value) }}</span>
        </div>
        <div class="track">
          <i :class="{ hot: value >= 80 }" :style="{ width: Math.min(100, value || 0) + '%' }"></i>
        </div>
      </div>
    </div>
    <div v-else-if="tab === 'network'" class="pings">
      <template v-if="node.pings.length">
        <div class="ping-row"><span>探测目标</span><span>延迟</span><span>丢包率</span></div>
        <div v-for="(ping, i) in node.pings.slice(0, 3)" :key="i" class="ping-row">
          <span>{{ ping.name }}</span><span>{{ ping.latest >= 0 ? ping.latest + ' ms' : '超时' }}</span
          ><span>{{ pct(ping.loss) }}</span>
        </div>
        <small v-if="node.pings.length > 3">另有 {{ node.pings.length - 3 }} 个探测目标</small>
      </template>
      <span v-else class="muted"><Radio :size="16" /> {{ node.online ? '暂无探测数据' : '节点已离线' }}</span>
    </div>
    <div v-else class="traffic-block">
      <div class="pair">
        <span
          >累计上传 <strong>{{ bytes(node.report.net_total_up) }}</strong></span
        ><span
          >累计下载 <strong>{{ bytes(node.report.net_total_down) }}</strong></span
        >
      </div>
      <template v-if="node.traffic_limit > 0">
        <div class="pair">
          <span
            >{{ methodNames[node.traffic_limit_type] || '较大值' }} · {{ bytes(node.traffic) }} /
            {{ bytes(node.traffic_limit) }}</span
          ><span>{{ pct(percent(node.traffic, node.traffic_limit)) }}</span>
        </div>
        <div class="track">
          <i :style="{ width: Math.min(100, percent(node.traffic, node.traffic_limit)) + '%' }"></i>
        </div>
      </template>
      <span v-else>未设置流量限额</span>
    </div>
    <div class="node-foot">
      <span><ArrowUp class="up" />{{ bytes(node.up, true) }}</span>
      <span><ArrowDown class="down" />{{ bytes(node.down, true) }}</span>
      <span class="uptime"><Clock3 />{{ uptime(node.uptime) }}</span>
    </div>
  </button>
</template>
