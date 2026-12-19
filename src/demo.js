const MB = 1024 ** 2,
  GB = MB * 1024
const data = [
  ['hk', '香港', 'HK-01', 'Debian 12', 4, 8, 18.6, 45.2, 32.8, 2.34, 8.72, 36],
  ['jp', '东京', 'JP-01', 'Ubuntu 24.04', 2, 4, 8.4, 28.6, 54.1, 1.16, 3.42, 128],
  ['us', '洛杉矶', 'US-01', 'Debian 12', 8, 16, 36.7, 62.3, 41.5, 5.48, 12.68, 65],
  ['sg', '新加坡', 'SG-01', 'Alpine 3.20', 2, 2, 12.3, 37.5, 24.4, 0.52, 5.34, 87],
  ['de', '法兰克福', 'DE-01', 'Debian 13', 4, 8, 24.1, 52.4, 18.2, 1.65, 4.38, 52],
  ['gb', '伦敦', 'UK-01', 'Ubuntu 22.04', 4, 4, 5.6, 16.4, 38.6, 0.38, 1.24, 47],
  ['kr', '首尔', 'KR-01', 'Rocky Linux 9', 2, 4, 21.8, 36.7, 47.8, 2.45, 3.24, 81],
  ['ca', '多伦多', 'CA-01', 'Debian 12', 4, 8, 9.3, 18.5, 33.6, 0.45, 2.68, 19],
  ['nl', '阿姆斯特丹', 'NL-01', 'Ubuntu 24.04', 8, 16, 26.1, 46.3, 35.8, 2.02, 3.64, 90],
]
const clients = {},
  reports = {}
const start = Date.now()
const carriers = ['中国电信', '中国联通', '中国移动']
data.forEach(([region, city, id, os, cpu_cores, ram, cpu, mem, disk, up, down, days], i) => {
  clients[id] = {
    uuid: id,
    name: city + ' · ' + id,
    region,
    os,
    cpu_cores,
    mem_total: ram * GB,
    cpu_name: i % 2 ? 'AMD EPYC 7B13' : 'Intel Xeon Platinum 8370C',
    arch: 'x86_64',
    weight: i,
    disk_total: ram * 20 * GB,
    group: ['亚洲', '亚洲', '北美', '亚洲', '欧洲', '欧洲', '亚洲', '北美', '欧洲'][i],
    currency: '¥',
    price: [68, 49, 219, 38, 128, 50, 79, 98, 108][i],
    billing_cycle: 30,
    expired_at: new Date(start + [23, 13, 27, 8, 15, 18, 24, 12, 19][i] * 86400000).toISOString(),
    traffic_limit: 2048 * GB,
    traffic_limit_type: 'sum',
  }
  reports[id] = {
    online: i !== 2,
    time: new Date(start - (i === 2 ? 1080000 : 0)).toISOString(),
    cpu,
    load: cpu / 100,
    load5: cpu / 110,
    load15: cpu / 130,
    ram: (mem * ram * GB) / 100,
    disk: (disk * ram * GB) / 5,
    uptime: (days * 24 + 4 + i) * 3600,
    net_in: down * MB,
    net_out: up * MB,
    net_total_up: up * 90 * GB,
    net_total_down: down * 60 * GB,
    ping: carriers.map((name, k) => {
      const avg = 10 + ((i * 17 + k * 23) % 95)
      return { name, avg, latest: avg + 2, min: avg - 3, max: avg + 18, loss: i === 3 ? 0.2 : 0 }
    }),
  }
})
export function request(method, { uuid, hours, type }) {
  if (method === 'getNodes') return clients
  if (method === 'getNodesLatestStatus')
    return Object.fromEntries(
      Object.entries(reports).map(([key, r], i) => {
        const offset = Math.sin(Date.now() / 6300 + i) * 0.08
        return [
          key,
          {
            ...r,
            cpu: r.cpu * (1 + offset),
            net_in: r.net_in * (1 + offset),
            net_out: r.net_out * (1 - offset),
          },
        ]
      }),
    )
  if (type === 'ping') {
    const end = Date.now(),
      from = end - hours * 3600000
    const tasks = carriers.map((name, id) => ({ name, id }))
    const records = []
    Object.keys(reports).forEach((client, i) => {
      if (uuid && client !== uuid) return
      for (const { id } of tasks) {
        for (let k = 0; k < 240; k++) {
          const time = from + ((k + 0.5) * (end - from)) / 240
          if (!reports[client].online && time > Date.parse(reports[client].time)) continue
          const value = Math.round(
            [45, 83, 216, 65, 177, 142, 68, 195, 157][i] +
              id * 11 +
              Math.sin(k / 13 + i) * 22 +
              7 * Math.cos(k),
          )
          const lost = (k * 17 + i * 13 + id * 5) % 107 < (k > 68 && k < 92 ? 12 : i % 4)
          records.push({ client, time: new Date(time).toISOString(), value: lost ? -1 : value, task_id: id })
        }
      }
    })
    return { tasks, records, from: new Date(from).toISOString(), to: new Date(end).toISOString() }
  }
  const base = reports[uuid]
  return {
    records: {
      [uuid]: Array.from({ length: 180 }, (_, i) => {
        const wave = 1 + 0.28 * Math.sin(i * 0.19) + 0.23 * Math.cos(i * 0.82) + 0.31 * (Math.random() - 0.5)
        return {
          time: new Date(Date.now() - ((179 - i) * hours * 3600000) / 179).toISOString(),
          cpu: base.cpu * wave,
          ram: base.ram * (0.95 + wave * 0.06),
          ram_total: clients[uuid].mem_total,
          net_in: base.net_in * wave,
          net_out: base.net_out * (2 - wave),
        }
      }),
    },
  }
}
