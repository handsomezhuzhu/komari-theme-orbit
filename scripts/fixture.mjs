// Serve the production build with a minimal local, read-only Komari API fixture.
import { preview } from 'vite'
const clients = {
  a: {
    name: '大阪 · KIX',
    group: '边缘',
    region: '🇯🇵',
    cpu_cores: 4,
    os: 'Ubuntu',
    mem_total: 4294967296,
    disk_total: 128849018880,
    weight: 1,
    price: 0.64,
    currency: 'USD',
    billing_cycle: 30,
    expired_at: new Date(Date.now() + 13 * 86400000).toISOString(),
  },
  b: { name: '待维护节点', region: 'US', weight: 2 },
}
const reports = {
  a: {
    online: true,
    uptime: 200000,
    ram: 2147483648,
    disk: 21474836480,
    cpu: 35.1,
    load: 0.01,
    load5: 0.02,
    load15: 0,
    net_total_up: 4294967296,
    net_total_down: 100000,
    net_out: 262144,
    net_in: 2097152,
    ping: { 1: { name: 'DNS', latest: 12, loss: 0 } },
  },
}
const api = {
  'common:getVersion': () => ({ version: 'v1.test', hash: '123456789' }),
  'common:getNodes': () => clients,
  'common:getNodesLatestStatus': () => reports,
  'common:getRecords': ({ uuid, hours, type }) =>
    type === 'ping'
      ? {
          tasks: [{ name: 'DNS', id: 1 }],
          records: [0, -1, 54, 12].map((value, i) => ({
            client: 'a',
            task_id: 1,
            time: new Date(Date.now() - (4 - i) * hours * 800000).toISOString(),
            value,
          })),
        }
      : {
          records: {
            [uuid]: [0, 1, 2].map((i) => ({
              time: new Date(Date.now() - i * hours * 1800000).toISOString(),
              cpu: [30, 70, 25][i],
            })),
          },
        },
}
const server = await preview({
  preview: { host: '127.0.0.1', port: 4174, strictPort: true },
  plugins: [
    {
      name: 'komari-fixture',
      configurePreviewServer(s) {
        s.middlewares.use(async (req, res, next) => {
          if (req.url === '/api/public') {
            res.setHeader('Content-Type', 'application/json')
            return res.end(
              JSON.stringify({
                status: 'success',
                data: {
                  sitename: '本地测试',
                  theme_settings: {
                    title: 'Local test',
                    icp: '测试 ICP 备案号',
                    policeBeian: '测试公网安备 00000000000000 号',
                    customFooterHtml: '<b>测试页脚</b><script>throw 1</script>',
                    motion: false,
                  },
                },
              }),
            )
          }
          if (req.url !== '/api/rpc2' || req.method !== 'POST') return next()
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          try {
            const { method, jsonrpc, id, params } = JSON.parse(Buffer.concat(chunks))
            if (jsonrpc !== '2.0' || !Object.hasOwn(api, method)) throw new Error()
            res.setHeader('Content-Type', 'application/json')
            res.end(JSON.stringify({ jsonrpc, id, result: api[method](params) }))
          } catch {
            res.statusCode = 400
            res.end()
          }
        })
      },
    },
  ],
})
server.printUrls()
