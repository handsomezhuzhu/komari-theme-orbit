<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChartNoAxesColumn,
  LayoutGrid,
  List,
  Moon,
  RefreshCw,
  Search,
  Server,
  Sun,
  X,
} from '@lucide/vue'
import { useMonitor } from './api'
import { bytes } from './metrics'
import Globe from './Globe.vue'
import { regionName, regionCode, cluster } from './geography'
import NodeCard from './NodeCard.vue'
import Detail from './Detail.vue'
import FilterMenu from './FilterMenu.vue'

const demo = __DEMO__ ? 'ORBIT / 演示数据' : ''
const { nodes, site, settings, last, busy, error, refresh } = useMonitor()
const tabs = [
  ['nodes', '节点总览', Server],
  ['network', '网络监测', Activity],
  ['traffic', '流量统计', ChartNoAxesColumn],
]
const tab = ref('nodes'),
  query = ref(''),
  group = ref(''),
  input = ref(null)
const mode = localStorage.getItem('appearance')
const dark = ref(mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme:dark)').matches))
watch(dark, (value) => document.documentElement.classList.toggle('dark', value), { immediate: true })
function toggleTheme() {
  dark.value = !dark.value
  localStorage.setItem('appearance', dark.value ? 'dark' : 'light')
}
const choice = ref(localStorage.getItem('orbit.view'))
const layout = computed(() => choice.value || settings.value.view || 'grid')
function changeView(key) {
  choice.value = key
  localStorage.setItem('orbit.view', key)
}
const groups = computed(() => {
  const counts = new Map()
  for (const node of nodes.value) counts.set(node.group, 1 + (counts.get(node.group) || 0))
  return [
    { name: '全部分组', value: '', count: nodes.value.length },
    ...Array.from(counts, ([value, count]) => ({ name: value, value, count })),
  ]
})
watch(groups, (items) => {
  if (!items.some((o) => o.value === group.value)) group.value = ''
})
const region = ref('')
const regions = computed(() => cluster(nodes.value))
watch(regions, (list) => {
  if (region.value && !list.some((r) => r.code === region.value)) region.value = ''
})
function setRegion(code) {
  region.value = code
  if (code) {
    group.value = ''
    query.value = ''
  }
}
const online = computed(() => nodes.value.filter((n) => n.online))
const places = computed(() => [
  { name: '全部地区', value: '', count: nodes.value.length, online: online.value.length },
  ...regions.value.map((r) => ({ ...r, value: r.code })),
])
const offline = computed(() => nodes.value.length - online.value.length)
const status = computed(
  () =>
    error.value ||
    (!last.value
      ? '正在连接'
      : !nodes.value.length
        ? '暂无监控节点'
        : offline.value
          ? offline.value + ' 个节点离线'
          : '所有节点运行正常'),
)
const shown = computed(() =>
  nodes.value.filter(
    (n) =>
      (!group.value || n.group === group.value) &&
      (!region.value || regionCode(n) === region.value) &&
      [n.name, n.code, regionName(n.code), n.group, n.tags, n.os]
        .join(' ')
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
)
function aggregate(key) {
  const rates = online.value.map((n) => n[key]).filter(Number.isFinite)
  return bytes(rates.length ? rates.reduce((a, b) => a + b, 0) : null, true).split(' ')
}
const stats = computed(() => [
  [Server, '在线节点', last.value ? online.value.length : '—', last.value ? '/ ' + nodes.value.length : ''],
  [ArrowUp, '上传速度', ...aggregate('up')],
  [ArrowDown, '下载速度', ...aggregate('down')],
])
const current = ref(null)
const selected = computed(() => nodes.value.find((n) => n.uuid === current.value))
const updated = computed(() => last.value?.toLocaleTimeString('zh-CN', { hour12: false }))
function clearFilter() {
  region.value = ''
  group.value = ''
  query.value = ''
}
function keydown(e) {
  if (selected.value || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === '/' && document.activeElement !== input.value) {
    e.preventDefault()
    input.value.focus()
  }
}
onMounted(() => window.addEventListener('keydown', keydown))
onUnmounted(() => window.removeEventListener('keydown', keydown))
</script>

<template>
  <main class="km-main">
    <section class="hero">
      <Globe :regions="regions" :selected="region" :motion="settings.motion !== false" @select="setRegion" />
      <header class="top">
        <div class="brand">
          <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
            <defs>
              <pattern
                id="logo"
                width="4.7"
                height="4.7"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(36)"
              >
                <rect width="2.95" height="5" fill="currentColor" />
              </pattern>
            </defs>
            <path fill="url(#logo)" d="M0 0h32v11L18 18 12 32H0zM32 15v17H16l5-11z" />
          </svg>
          <span :title="site">{{ site }}</span>
        </div>
        <nav class="km-navbar">
          <button
            type="button"
            v-for="[key, label, icon] in tabs"
            :key="key"
            :aria-pressed="tab === key"
            @click="tab = key"
          >
            <component :is="icon" :size="16" />{{ label }}
          </button>
        </nav>
        <div class="actions">
          <button
            class="glass"
            :title="dark ? '切换浅色' : '切换深色'"
            :aria-label="dark ? '切换浅色' : '切换深色'"
            @click="toggleTheme"
          >
            <component :is="dark ? Sun : Moon" :size="17" />
          </button>
          <button class="glass" aria-label="刷新数据" title="刷新数据" @click="refresh()" :disabled="busy">
            <RefreshCw :size="16" :class="{ busy }" />
          </button>
        </div>
      </header>
      <div class="intro">
        <div class="health" :class="{ warn: error || offline, waiting: !last && !error }">
          <i class="dot"></i>{{ status }}
        </div>
        <h1 :class="{ long: (settings.title || '').length > 15 }">
          {{ settings.title || 'System Status' }}<em>.</em>
        </h1>
        <div class="stats">
          <div class="stat" v-for="[icon, label, val, unit] in stats" :key="label">
            <div><component :is="icon" :size="16" />{{ label }}</div>
            <strong
              >{{ val }} <small>{{ unit }}</small></strong
            >
          </div>
        </div>
      </div>
    </section>
    <section class="directory km-instance-server-list">
      <div class="toolbar">
        <div class="section-title">
          <h2>{{ tab === 'nodes' ? '节点列表' : tab === 'network' ? '网络监测' : '流量统计' }}</h2>
          <span class="count">{{ shown.length }}</span>
          <span class="update" v-if="last">{{ error ? '上次更新' : '更新于' }} {{ updated }}</span>
          <FilterMenu
            kind="region"
            label="地区"
            :options="places"
            :model-value="region"
            @update:model-value="setRegion"
          />
        </div>
        <div class="tools">
          <FilterMenu kind="group" label="分组" :options="groups" v-model="group" />
          <label class="search field">
            <Search :size="16" />
            <input
              ref="input"
              placeholder="搜索节点"
              v-model="query"
              aria-label="搜索节点"
              @keydown.esc="query = ''"
            />
            <button v-if="query" aria-label="清空搜索" @click="query = ''"><X :size="15" /></button>
            <kbd v-else>/</kbd>
          </label>
          <div class="switch">
            <button
              aria-label="卡片视图"
              title="卡片视图"
              :aria-pressed="layout === 'grid'"
              @click="changeView('grid')"
            >
              <LayoutGrid :size="17" />
            </button>
            <button
              aria-label="列表视图"
              title="列表视图"
              :aria-pressed="layout === 'list'"
              @click="changeView('list')"
            >
              <List :size="18" />
            </button>
          </div>
        </div>
      </div>
      <div class="notice" v-if="error" role="alert">
        {{ error }}{{ last ? '，当前显示上次更新的数据' : '' }}
        <button @click="refresh()" :disabled="busy">{{ busy ? '连接中…' : '重新连接' }}</button>
        <a href="/admin" v-if="!demo">登录</a>
      </div>
      <div class="cards" :class="layout" v-if="shown.length">
        <NodeCard
          v-for="node in shown"
          :key="node.uuid"
          :node="node"
          :tab="tab"
          @click="current = node.uuid"
        />
      </div>
      <div class="empty" v-else-if="!error">
        {{ !last ? '正在加载…' : !nodes.length ? '暂无可见节点' : '未找到匹配的节点' }}
        <button v-if="group || query || region" @click="clearFilter">清除筛选</button>
      </div>
    </section>
    <footer class="km-footer">
      <span>Powered by Komari Monitor.</span>
      <span v-if="demo">{{ demo }}</span>
      <a v-else href="/admin">管理后台 <ArrowUpRight :size="14" /></a>
    </footer>
    <Detail v-if="selected" :node="selected" :error="error" @close="current = null" />
  </main>
</template>
