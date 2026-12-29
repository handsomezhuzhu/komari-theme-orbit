const MB = 1024 ** 2,
  GB = MB * 1024
const data = [
  [
    'hk',
    '香港',
    'HK-01',
    'Debian 12',
    4,
    8,
    18.6,
    45.2,
    32.8,
    2.34,
    8.72,
    36,
    '¥',
    68,
    23,
    2048,
    '亚洲',
    'CN2 GIA 精品线路 · 亚洲核心出口',
    '主力;CN2;BGP',
  ],
  [
    'jp',
    '东京',
    'JP-01',
    'Ubuntu 24.04',
    2,
    4,
    8.4,
    28.6,
    54.1,
    1.16,
    3.42,
    128,
    '¥',
    49,
    13,
    2048,
    '亚洲',
    '东京 Equinix TY8 · 软银直连',
    '软银;东京',
  ],
  [
    'us',
    '洛杉矶',
    'US-01',
    'Debian 12',
    8,
    16,
    36.7,
    62.3,
    41.5,
    5.48,
    12.68,
    65,
    '$',
    29.9,
    27,
    4096,
    '北美',
    '例行硬件维护中，历史数据保持可读',
    '美西;大带宽',
  ],
  [
    'sg',
    '新加坡',
    'SG-01',
    'Alpine 3.20',
    2,
    2,
    12.3,
    37.5,
    24.4,
    0.52,
    5.34,
    87,
    '$',
    5.5,
    8,
    0,
    '亚洲',
    '东南亚低延迟边缘节点 · 不限流量',
    '边缘;新加坡',
  ],
  [
    'de',
    '法兰克福',
    'DE-01',
    'Debian 13',
    4,
    8,
    24.1,
    52.4,
    18.2,
    1.65,
    4.38,
    52,
    '€',
    14.9,
    15,
    2048,
    '欧洲',
    '法兰克福 DE-CIX 接入 · 欧洲核心节点',
    '欧洲;BGP',
  ],
  [
    'gb',
    '伦敦',
    'UK-01',
    'Ubuntu 22.04',
    4,
    4,
    5.6,
    16.4,
    38.6,
    0.38,
    1.24,
    47,
    '$',
    7,
    18,
    2048,
    '欧洲',
    '伦敦 Docklands · 备用节点',
    '欧洲;备用',
  ],
  [
    'kr',
    '首尔',
    'KR-01',
    'Rocky Linux 9',
    2,
    4,
    21.8,
    36.7,
    47.8,
    2.45,
    3.24,
    81,
    '¥',
    79,
    24,
    2048,
    '亚洲',
    '首尔 KT 线路 · 东亚加速节点',
    '东亚;加速',
  ],
  [
    'ca',
    '多伦多',
    'CA-01',
    'Debian 12',
    4,
    8,
    9.3,
    18.5,
    33.6,
    0.45,
    2.68,
    19,
    '$',
    12,
    12,
    2048,
    '北美',
    '北美东部中转节点',
    '北美',
  ],
  [
    'nl',
    '阿姆斯特丹',
    'NL-01',
    'Ubuntu 24.04',
    8,
    16,
    26.1,
    46.3,
    35.8,
    2.02,
    3.64,
    90,
    '€',
    12.5,
    19,
    4096,
    '欧洲',
    '阿姆斯特丹 AMS-IX · 欧洲大流量节点',
    '欧洲;大流量',
  ],
]
const clients = {},
  reports = {}
const start = Date.now()
const pingTasks = [
  { id: 1, weight: 1, name: '广东电信', offset: 0 },
  { id: 2, weight: 2, name: '广东联通', offset: 6 },
  { id: 3, weight: 3, name: '广东移动', offset: 11 },
  { id: 4, weight: 4, name: '上海电信', offset: -4 },
  { id: 5, weight: 5, name: '上海联通', offset: 3 },
  { id: 6, weight: 6, name: '上海移动', offset: 8 },
]
data.forEach(
  (
    [
      region,
      city,
      id,
      os,
      cpu_cores,
      ram,
      cpu,
      mem,
      disk,
      up,
      down,
      days,
      currency,
      price,
      leftDays,
      limitGb,
      group,
      public_remark,
      tags,
    ],
    i,
  ) => {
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
      group,
      public_remark,
      tags,
      currency,
      price,
      billing_cycle: 30,
      expired_at: new Date(start + leftDays * 86400000).toISOString(),
      traffic_limit: limitGb * GB,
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
      ping: Object.fromEntries(
        pingTasks.map((task, k) => {
          const avg = Math.max(8, 14 + ((i * 17 + k * 13) % 90) + task.offset)
          return [
            String(task.id),
            { name: task.name, avg, latest: avg + 2, min: avg - 3, max: avg + 18, loss: i === 3 ? 0.2 : 0 },
          ]
        }),
      ),
    }
  },
)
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
    const tasks = pingTasks.map(({ id, weight, name }) => ({ id, weight, name }))
    const records = []
    Object.keys(reports).forEach((client, i) => {
      if (uuid && client !== uuid) return
      const points = hours === 1 ? 120 : 180
      for (const task of pingTasks) {
        const skew = ((task.id * 7) % 11) * 1800
        for (let k = 0; k < points; k++) {
          const time = from + ((k + 0.5) * (end - from)) / points - skew
          if (time < from || time > end) continue
          if (!reports[client].online && time > Date.parse(reports[client].time)) continue
          const value = Math.max(
            6,
            Math.round(
              [34, 72, 186, 56, 162, 134, 61, 178, 148][i] +
                task.offset +
                task.id * 3 +
                Math.sin(k / 11 + i + task.id) * 16 +
                5 * Math.cos(k),
            ),
          )
          const lost = (k * 17 + i * 13 + task.id * 5) % 107 < (k > 34 && k < 46 ? 10 : i % 4)
          records.push({
            client,
            time: new Date(time).toISOString(),
            value: lost ? -1 : value,
            task_id: task.id,
          })
        }
      }
    })
    records.sort((a, b) => Date.parse(a.time) - Date.parse(b.time))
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
