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
    net_out: 262144,
    net_in: 2097152,
    ping: { 1: { name: 'DNS', latest: 12, loss: 0 } },
  },
}
const api = {
  'common:getNodes': () => clients,
  'common:getNodesLatestStatus': () => reports,
  'common:getRecords': ({ uuid, hours }) => ({
    records: {
      [uuid]: [0, 1, 2].map((i) => ({
        time: new Date(Date.now() - i * hours * 1800000).toISOString(),
        cpu: [30, 70, 25][i],
      })),
    },
  }),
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
                data: { sitename: '本地测试', theme_settings: { title: 'Local test', motion: false } },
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
