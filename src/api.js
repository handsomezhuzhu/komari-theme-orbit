import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import { assemble, historyPoints } from './metrics'

const demo = __DEMO__ ? import('./demo') : null
let id = 0
async function read(url, init) {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000), cache: 'no-store', ...init })
  if ([401, 403].includes(response.status)) throw new Error('请先登录 Komari 查看节点')
  if (!response.ok) throw new Error('请求失败 · HTTP ' + response.status)
  return response.json()
}
async function rpc(method, params = {}) {
  if (demo) return (await demo).request(method, params)
  const response = await read('/api/rpc2', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++id, method: 'common:' + method, params }),
  })
  if (response.error || typeof response.result !== 'object' || !response.result)
    throw new Error('无法读取 Komari 数据')
  return response.result
}
export async function loadHistory(uuid, hours) {
  return historyPoints(await rpc('getRecords', { type: 'load', uuid, hours, maxCount: 240 }), uuid)
}

export function useMonitor() {
  const nodes = shallowRef([]),
    settings = ref({}),
    site = ref('Komari')
  const last = ref(null),
    error = ref(''),
    busy = ref(false)
  let timer,
    stopped = false,
    clients,
    fetchedAt = 0
  async function refresh(force = true) {
    if (busy.value || stopped) return
    clearTimeout(timer)
    busy.value = true
    try {
      const renew = force || !clients || Date.now() - fetchedAt >= 60000
      const [info, reports] = await Promise.all([
        renew ? rpc('getNodes') : clients,
        rpc('getNodesLatestStatus'),
      ])
      nodes.value = assemble(info, reports)
      clients = info
      if (renew) fetchedAt = Date.now()
      last.value = new Date()
      error.value = ''
    } catch (e) {
      error.value = e.message.startsWith('请先') ? e.message : '无法连接 Komari'
    } finally {
      busy.value = false
      const interval = Math.max(2, Math.min(60, Number(settings.value.interval) || 3))
      if (!stopped && !document.hidden) timer = setTimeout(() => refresh(false), interval * 1000)
    }
  }
  function onVisibility() {
    if (document.hidden) clearTimeout(timer)
    else refresh()
  }
  onMounted(() => {
    if (!demo)
      read('/api/public')
        .then(({ data }) => {
          site.value = data.sitename || data.site_name || site.value
          settings.value = data.theme_settings || {}
        })
        .catch(() => {})
    refresh()
    document.addEventListener('visibilitychange', onVisibility)
  })
  onUnmounted(() => {
    stopped = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', onVisibility)
  })
  return { nodes, site, settings, last, busy, error, refresh }
}
