# Komari Orbit

Orbit 是一个基于 Vue 3 和 Vite 的中文 Komari 主题。视觉参考 [The Content Architecture](https://www.contentarchitecture.dev/)，功能布局参考 [Komari Emerald](https://github.com/Tokinx/komari-theme-emerald)。

[在线体验 Komari Orbit](https://handsomezhuzhu.github.io/komari-theme-orbit/) · 使用 9 个模拟节点，可切换明暗模式、筛选地区和查看延迟历史。

[![Komari Orbit 深色桌面版与浅色手机版预览，使用演示数据](./preview.png)](https://handsomezhuzhu.github.io/komari-theme-orbit/)

## 安装

从 [GitHub Releases](https://github.com/handsomezhuzhu/komari-theme-orbit/releases/latest) 下载名为 `komari-theme-orbit-版本号.zip` 的主题包。GitHub 自动生成的 Source code 压缩包只包含源码。

1. 登录 Komari 管理后台，进入「设置 → 主题管理」。
2. 上传 `komari-theme-orbit-1.4.4.zip`，无需解压。选择并启用 Komari Orbit，刷新首页。
3. 在 Orbit 设置中可更改标题、刷新间隔（默认 3 秒，范围 2–60 秒）、默认视图和地球动画。标题末尾由主题自动添加橙色句点。浏览器会记住用户切换的明暗模式和视图。若系统启用减少动态效果，地球默认暂停。

## 后台更新

从 1.4.0 或更早版本升级时，请先上传一次新版 ZIP，或在「从 URL 导入」中填入 `https://github.com/handsomezhuzhu/komari-theme-orbit`，确认覆盖同名主题。旧版清单无法自动定位此仓库。

从 1.4.1 起，可直接在「主题管理」中点击 Orbit 的「更新」。Komari 会读取本地清单中的仓库地址，下载最新正式 Release 的第一个附件。服务器需要能访问 GitHub API 和附件下载地址。

## ASCII 地球与筛选菜单

- 地球使用随明暗模式切换的 ASCII 字符和渐隐点阵。拖动旋转地球，暂停按钮可停止自转、文字环、节点脉冲和沿弧线移动的光点。悬停地区标签可查看在线数和上下行速度。标点颜色中，橙色表示全部在线，黄色表示部分在线，红色表示全部离线。
- 字符密度区分海洋和陆地，外圈显示地区代码和在线状态。点击标点或标签即可筛选并聚焦该地区，此操作会清空之前的搜索和分组。
- 在「节点列表」同一行打开地区菜单，查看各地区的在线数和总数。选择「全部地区」恢复全局视角。选项超过 7 个时，菜单可按名称或代码搜索。方向键切换选项，回车确认，Esc 关闭。
- 按 Komari 的 `region` 字段分组，识别两位地区代码和旗帜表情。同地区节点共用一个大致坐标。无法识别的节点保留在列表中，归入「未知地区」，不参与地图标注。弧线仅用来展示分布，不代表实际网络链路或传输方向。
- 地理数据随安装包提供，无需外部地图接口或访客定位。点阵底图取自 [Natural Earth / world-atlas](https://github.com/topojson/world-atlas)，地区编号来自 [country-json](https://github.com/samayo/country-json)。执行 `node scripts/geography.mjs` 可重新生成数据。

## 使用

- 每张卡片同时显示 CPU、1/5/15 分钟负载、内存、硬盘、流量、速率、在线时长、费用和到期信息。离线节点保留历史和累计值，实时指标留空，红色虚线标识离线状态。
- 在右上角打开「设置」，可选择深色模式、仅显示在线节点、隐藏费用与剩余价值；点击设置旁的「管理后台」按钮可直接进入 Komari 后台。偏好保存在当前浏览器，只影响页面展示。页脚署名指向 [komari-theme-orbit](https://github.com/handsomezhuzhu/komari-theme-orbit) 仓库。
- 在「Orbit 设置」中选填完整的「ICP 备案号」和「公安联网备案号」，保存后刷新首页即可看到对应的查询链接。公安备案图标随主题打包，显示在公安备案号左侧。留空的项目自动隐藏。已有的自定义页脚仍可使用，支持文本、链接、换行和强调标签。
- 手机上点按页脚的「Powered by Komari Monitor」可查看服务端版本、提交号和主题构建时间。
- 剩余价值按费用乘剩余天数再除以计费周期天数估算，已到期计零，超百年按长期处理，无法估算的节点跳过。汇总只显示人民币（CNY），逐台折算后合计，保留两位小数。节点费用仍显示原币。美元符号 `$` 按 USD 处理，`¥` 和 `￥` 按 CNY 处理，日元请使用 `JPY`。
- 在「外币兑人民币汇率」可填入每单位外币对应的人民币金额，例如 `USD=7,EUR=8`（仅为格式示例）。手动汇率优先，未识别的币种不计入合计并提示缺少汇率。悬停「剩余价值」可查看换算来源。
- 开启「自动更新人民币汇率」时，仅在需要换算未指定汇率的外币时，访客浏览器才会向 [Exchange API](https://github.com/fawazahmed0/exchange-api) 的 Cloudflare 镜像或 jsDelivr 请求日汇率表。不会发送节点信息或价格。成功后缓存一天，失败时使用缓存或随包的参考汇率。关闭后只用手动和内置汇率。
- 数值刷新参考 [Glyphscape](https://github.com/baranwang/komari-theme-glyphscape/blob/main/src/components/Hero.tsx) 的约 550 毫秒减速过渡。速度和容量先按字节插值，再按 1024 进位格式化。初次加载、缺测和系统偏好减少动态效果时直接显示结果。
- 卡片底部显示最近一小时全部目标的平均延迟和丢包率，每分钟更新一次。两条色带各分十格，从左到右每格六分钟。悬停查看详细数据。灰色表示无记录，绿色到红色表示从低到高。延迟按成功探测取平均，负值计丢包，零毫秒有效。全丢包显示超时。
- 能识别三家运营商的任务按电信、联通、移动顺序展示最后一次探测，否则展示最多三个实际任务。点击节点可在详情中按目标查看 1 小时、6 小时、24 小时或 7 天的探测历史，拖动滑块检查各时段。超过一小时的请求每台最多取 12000 条采样，结果可能与完整记录有差异。
- 按 `/` 聚焦搜索框。节点名称、地区代码、系统、标签和分组均可搜索。按 Esc 清空搜索或关闭详情。
- 页首统计全部可见节点，实时用量及网速只汇总在线节点，容量包含离线节点，累计流量为服务端返回的上下行之和。下方列表单独响应搜索与分组筛选。节点流量进度按配置的限额类型计算，无限额时显示双向合计。容量和速度按 1024 进位。
- 右上角刷新按钮同步节点清单和最新状态。默认每分钟更新一次节点清单，后台标签页暂停轮询。暂停动画不会停止采集。
- 探测目标依赖 Komari 的 Ping 任务。没有历史采样时，详情页会提示暂无数据。私有站点请通过 Komari 原生管理入口登录。

## 本地运行

使用 Node.js 22.12+ 和 npm。在项目目录执行以下命令。

```sh
npm ci
npm run dev
```

本地开发默认使用与在线预览相同的模拟节点，页脚标明演示数据。生产包不包含演示模块。要在 PowerShell 中联调现有 Komari，可用以下命令启动开发服务，替换示例地址。该变量只决定开发代理，不会写入生产包。

```powershell
$env:KOMARI_URL = 'https://monitor.example.com'
npm run dev
```

## 构建和验证

```sh
npm test
npm run build
node scripts/fixture.mjs
```

构建脚本会将主题清单、预览图与 dist 目录压缩到项目根目录，校验资源引用、HTML 占位符和演示数据隔离。第三方授权文本位于 dist/NOTICE.txt。最后一条命令可选，在 http://127.0.0.1:4174/ 用本地接口样例检查生产构建，包含一台在线节点和一台离线节点。按 Ctrl+C 结束。单独执行 npm run preview 不提供后端。

## GitHub Pages 预览

推送到 `main` 或在该分支手动运行 `Theme checks` 后，GitHub Actions 会在测试和两种构建通过后部署预览。拉取请求只运行检查。预览使用浏览器内的模拟数据，无需配置 Komari 服务地址或密钥。

本地运行 `npm run build:pages` 生成独立目录 `dist-pages/`，再运行 `npm run preview -- --outDir dist-pages` 查看。该目录与正式主题的 `dist/` 和 ZIP 安装包相互独立。

## 接口要求

需要支持 [Komari JSON-RPC 接口](https://komari-document.pages.dev/dev/api) 及[自定义主题](https://komari-document.pages.dev/dev/theme)的服务端。

| 请求 | 用途 |
| --- | --- |
| GET /api/public | 站点名称和 theme_settings |
| POST /api/rpc2 · common:getNodes | 可见节点信息 |
| POST /api/rpc2 · common:getNodesLatestStatus | 实时负载、流量和 Ping 统计 |
| POST /api/rpc2 · common:getRecords | 历史负载和 Ping 探测样本 |
| POST /api/rpc2 · common:getVersion | 页脚的服务端版本和提交号 |

正式包使用同源接口，无需在前端填写 API 密钥。生产安装仍需在实际 Komari 实例上确认权限和接口版本。

## 版本管理

主分支为 `main`。建议在 `feat/功能名` 或 `fix/问题名` 分支开发，提交前运行 `npm test` 和 `npm run build`。推送到主分支或提交拉取请求后，GitHub Actions 会执行相同检查。

发布时同步更新 `package.json`、`package-lock.json` 和 `komari-theme.json` 的版本号，补充 [更新记录](./CHANGELOG.md)，在通过检查的提交上创建 `vX.Y.Z` 标签。将构建得到的安装包作为同名 Release 的第一个附件上传。依赖、构建目录和安装包均不纳入 Git 源码历史。
