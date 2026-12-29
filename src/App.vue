<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  Settings,
  LayoutDashboard,
  MemoryStick,
  HardDrive,
  Wallet,
  ArrowLeftRight,
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ChevronDown,
  LayoutGrid,
  List,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
} from '@lucide/vue'
import DOMPurify from 'dompurify'
import { filings } from './filings'
import policeBadge from './police-filing.png?inline'
import { overview } from './summary'
import { useMonitor } from './api'
import Roll from './Roll.vue'
import { cachedRates, fetchRates } from './rates'
import Globe from './Globe.vue'
import { regionName, regionCode, cluster } from './geography'
import NodeCard from './NodeCard.vue'
import Detail from './Detail.vue'
import FilterMenu from './FilterMenu.vue'

const demo = __DEMO__ ? 'ORBIT / 演示数据' : ''
const { nodes, site, settings, settingsReady, last, busy, error, refresh, version, pings, pingError } =
  useMonitor()
const themeVersion = __THEME_VERSION__
const built = new Date(__BUILD_TIME__).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
const buildInfo = '构建于 ' + built + ' (UTC+8)'
const serverVersion = computed(() =>
  [version.value?.version, version.value?.hash?.slice(0, 7)].filter(Boolean).join(' '),
)
function revealBuild(event) {
  if (event.target.open) event.target.scrollIntoView({ block: 'nearest' })
}
const footer = computed(() =>
  DOMPurify.sanitize(String(settings.value.customFooterHtml || ''), {
    ALLOWED_TAGS: ['a', 'span', 'br', 'p', 'strong', 'b', 'em'],
    ALLOWED_ATTR: ['href', 'title'],
  }),
)
const records = computed(() => filings(settings.value, footer.value))
const preferences = ref(),
  demoAdmin = ref()
function preference(key) {
  const value = ref(localStorage.getItem('orbit.' + key) === 'true')
  watch(value, (v) => localStorage.setItem('orbit.' + key, String(v)))
  return value
}
const onlyLive = preference('online'),
  hideCost = preference('hideCost')
const query = ref(''),
  group = ref(''),
  input = ref(null)
const mode = localStorage.getItem('appearance')
const dark = ref(
  mode
    ? mode === 'dark' || (mode === 'system' && matchMedia('(prefers-color-scheme:dark)').matches)
    : __DEMO__,
)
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
const shown = computed(() =>
  nodes.value.filter(
    (n) =>
      (!onlyLive.value || n.online) &&
      (!group.value || n.group === group.value) &&
      (!region.value || regionCode(n) === region.value) &&
      [n.name, n.code, regionName(n.code), n.group, n.tags, n.os]
        .join(' ')
        .toLowerCase()
        .includes(query.value.trim().toLowerCase()),
  ),
)
const now = computed(() => last.value?.getTime() || Date.now())
const quotes = shallowRef(cachedRates())
const totals = computed(() =>
  overview(
    nodes.value,
    now.value,
    settings.value.rates,
    settings.value.liveRates === false ? undefined : quotes.value,
  ),
)
let retryAt = 0
watch(
  () => [settingsReady.value, totals.value.needsRates, now.value, hideCost.value],
  async () => {
    if (
      !settingsReady.value ||
      !totals.value.needsRates ||
      settings.value.liveRates === false ||
      hideCost.value ||
      Date.now() < retryAt
    )
      return
    retryAt = Date.now() + 3600000
    quotes.value = await fetchRates()
  },
)
const stats = computed(() => {
  const d = totals.value
  const note = ['按费用、周期和到期时间估算', ...d.sources]
  if (d.missing.length) note.push('缺少汇率，未计入 ' + d.missing.join('、'))
  return [
    { icon: MemoryStick, label: '内存用量', value: d.memory, total: d.memTotal, kind: 'bytes' },
    {
      icon: Wallet,
      label: '剩余价值',
      value: d.remainingCny,
      kind: 'cny',
      hint: hideCost.value ? '' : note.join(' · '),
      partial: d.missing.length && !hideCost.value,
    },
    { icon: ArrowUp, label: '实时上行', value: d.up, kind: 'speed' },
    { icon: HardDrive, label: '硬盘用量', value: d.disk, total: d.diskTotal, kind: 'bytes' },
    { icon: ArrowLeftRight, label: '累计流量', value: d.traffic, kind: 'bytes' },
    { icon: ArrowDown, label: '实时下行', value: d.down, kind: 'speed' },
  ]
})
const current = ref(null)
const selected = computed(() => nodes.value.find((n) => n.uuid === current.value))
const updated = computed(() => last.value?.toLocaleTimeString('zh-CN', { hour12: false }))
function clearFilter() {
  onlyLive.value = false
  region.value = ''
  group.value = ''
  query.value = ''
}
function keydown(e) {
  if (preferences.value?.open || demoAdmin.value?.open || selected.value || e.ctrlKey || e.metaKey || e.altKey)
    return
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
      <Globe
        :dark="dark"
        :regions="regions"
        :selected="region"
        :motion="settings.motion !== false"
        @select="setRegion"
      />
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
            <path id="orbit-mark" fill="url(#logo)" d="M0 0h32v11L18 18 12 32H0zM32 15v17H16l5-11z" />
          </svg>
          <span :title="site">{{ site }}</span>
          <span v-if="demo" class="demo-tag" title="当前为模拟节点演示页面">预览</span>
        </div>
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
          <button class="glass" aria-label="设置" title="设置" @click="preferences.showModal()">
            <Settings :size="18" />
          </button>
          <a v-if="!demo" class="glass" href="/admin" aria-label="管理后台" title="管理后台">
            <LayoutDashboard :size="17" />
          </a>
          <button
            v-else
            class="glass"
            aria-label="管理后台"
            title="管理后台（在线预览）"
            @click="demoAdmin.showModal()"
          >
            <LayoutDashboard :size="17" />
          </button>
        </div>
      </header>
      <div class="intro">
        <div class="heading">
          <h1 :class="{ long: (settings.title || '').length > 15 }">
            {{ settings.title || 'System Status' }}<em>.</em>
          </h1>
          <div class="health" v-if="last">
            <i class="dot"></i><Roll :value="online.length" />在线
            <i class="dot" :class="{ lost: offline }"></i><Roll :value="offline" />离线
          </div>
          <span v-else class="health">{{ error || '正在连接' }}</span>
        </div>
        <div class="stats">
          <div
            class="stat"
            v-for="{ icon, label, kind, value, total, hint, partial } in stats"
            :key="label"
            :title="hint"
          >
            <div><component :is="icon" :size="15" />{{ label }}<small v-if="partial">缺汇率</small></div>
            <strong
              ><template v-if="kind === 'cny' && hideCost">••••</template
              ><Roll v-else large :kind="kind" :value="value" :total="total"
            /></strong>
          </div>
        </div>
      </div>
    </section>
    <section class="directory km-instance-server-list">
      <div class="toolbar">
        <div class="section-title">
          <h2>节点列表</h2>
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
        <a href="/admin" v-if="!demo && error.startsWith('请先')">登录</a>
      </div>
      <div class="cards" :class="layout" v-if="shown.length">
        <NodeCard
          v-for="(node, index) in shown"
          :style="{ '--delay': Math.min(index, 8) * 45 + 'ms' }"
          :key="node.uuid"
          :node="node"
          :now="now"
          :hide-cost="hideCost"
          :series="pings.get(node.uuid)"
          :ping-error="pingError"
          @click="current = node.uuid"
        />
      </div>
      <div class="empty" v-else-if="!error">
        {{ !last ? '正在加载…' : !nodes.length ? '暂无可见节点' : '未找到匹配的节点' }}
        <button v-if="group || query || region || onlyLive" @click="clearFilter">清除筛选</button>
      </div>
    </section>
    <footer class="km-footer">
      <div class="credits">
        <a
          class="author"
          href="https://github.com/handsomezhuzhu/komari-theme-orbit"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Komari Orbit GitHub 仓库"
        >
          <svg class="footer-mark" viewBox="0 0 32 32" width="16" height="16" aria-hidden="true">
            <use href="#orbit-mark" />
          </svg>
          <span
            >Orbit <span class="theme-version">v{{ themeVersion }}</span></span
          >
          <span class="credit-divider" aria-hidden="true">·</span>
          <span><span class="desktop-only">GitHub </span>@handsomezhuzhu</span>
          <ArrowUpRight :size="14" />
        </a>
        <span class="desktop-only">Powered by Komari Monitor {{ serverVersion }}</span>
      </div>
      <div class="footer-meta">
        <div class="filings" v-if="records.length">
          <a
            v-for="item in records"
            :key="item.href"
            :href="item.href"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img v-if="item.badge" :src="policeBadge" alt="" width="18" height="20" />
            <span>{{ item.label }}</span>
          </a>
        </div>
        <div v-if="footer" class="custom-footer" v-html="footer"></div>
        <span v-if="demo">{{ demo }}</span>
        <span class="desktop-only">{{ buildInfo }}</span>
      </div>
      <details class="mobile-build" @toggle="revealBuild">
        <summary>Powered by Komari Monitor <ChevronDown :size="14" aria-hidden="true" /></summary>
        <div v-if="serverVersion">Komari {{ serverVersion }}</div>
        <div>{{ buildInfo }}</div>
      </details>
    </footer>
    <dialog ref="preferences" aria-label="显示设置" class="preferences" @click.self="preferences.close()">
      <article>
        <header class="pair">
          <h2>显示设置</h2>
          <button class="field" aria-label="关闭设置" @click="preferences.close()"><X :size="18" /></button>
        </header>
        <button role="switch" :aria-checked="dark" @click="toggleTheme">深色模式<i /></button>
        <button role="switch" :aria-checked="onlyLive" @click="onlyLive = !onlyLive">
          仅显示在线节点<i />
        </button>
        <button role="switch" :aria-checked="hideCost" @click="hideCost = !hideCost">
          隐藏费用与剩余价值<i />
        </button>
      </article>
    </dialog>
    <dialog
      v-if="demo"
      ref="demoAdmin"
      aria-label="管理后台"
      class="preferences demo-dialog"
      @click.self="demoAdmin.close()"
    >
      <article>
        <header class="pair">
          <h2>管理后台</h2>
          <button class="field" aria-label="关闭弹窗" @click="demoAdmin.close()"><X :size="18" /></button>
        </header>
        <p>当前为 Komari Orbit 在线预览页面，节点、流量与延迟数据均为前端模拟生成，不包含真实后台。</p>
        <p>在 Komari 实例中启用本主题后，点击此处即可直接进入 <code>/admin</code> 管理后台。</p>
        <a
          class="demo-link"
          href="https://github.com/handsomezhuzhu/komari-theme-orbit"
          target="_blank"
          rel="noopener noreferrer"
        >
          前往 GitHub 仓库与安装说明 <ArrowUpRight :size="15" />
        </a>
      </article>
    </dialog>
    <Detail
      :ping-series="pings.get(selected.uuid)"
      :ping-error="pingError"
      v-if="selected"
      :node="selected"
      :error="error"
      @close="current = null"
    />
  </main>
</template>
