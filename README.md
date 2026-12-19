# Komari Orbit

Orbit 是一个基于 Vue 3 和 Vite 的中文 Komari 主题。视觉参考 [The Content Architecture](https://www.contentarchitecture.dev/)，功能布局参考 [Komari Emerald](https://github.com/Tokinx/komari-theme-emerald)。

![Orbit 演示数据预览](./preview.png)

## 安装

从 [GitHub Releases](https://github.com/handsomezhuzhu/komari-theme-orbit/releases/latest) 下载名为 `komari-theme-orbit-版本号.zip` 的主题包。GitHub 自动生成的 Source code 压缩包只包含源码。

1. 登录 Komari 管理后台，进入「设置 → 主题管理」。
2. 上传 `komari-theme-orbit-1.2.0.zip`，无需解压。选择并启用 Komari Orbit，刷新首页。
3. 在 Orbit 设置中可更改标题、刷新间隔（默认 3 秒，范围 2–60 秒）、默认视图和地球动画。标题末尾由主题自动添加橙色句点。浏览器会记住用户切换的明暗模式和视图。若系统启用减少动态效果，地球默认暂停。

## ASCII 地球与筛选菜单

- 拖动旋转地球。悬停地区标签可查看在线数和上下行速度。标点颜色中，橙色表示全部在线，黄色表示部分在线，红色表示全部离线。
- 字符密度区分海洋和陆地，外圈显示地区代码和在线状态。点击标点或标签即可筛选并聚焦该地区，此操作会清空之前的搜索和分组。
- 在「节点列表」同一行打开地区菜单，查看各地区的在线数和总数。选择「全部地区」恢复全局视角。选项超过 7 个时，菜单可按名称或代码搜索。方向键切换选项，回车确认，Esc 关闭。
- 按 Komari 的 `region` 字段分组，识别两位地区代码和旗帜表情。同地区节点共用一个大致坐标。无法识别的节点保留在列表中，归入「未知地区」，不参与地图标注。弧线仅用来展示分布，不代表实际网络链路或传输方向。
- 地理数据随安装包提供，无需外部地图接口或访客定位。点阵底图取自 [Natural Earth / world-atlas](https://github.com/topojson/world-atlas)，地区编号来自 [country-json](https://github.com/samayo/country-json)。执行 `node scripts/geography.mjs` 可重新生成数据。

## 使用

- 顶部切换节点总览、网络监测和流量统计。点击节点打开详情，可查看硬件信息和 1 小时至 7 天的历史趋势。
- 按 `/` 聚焦搜索框。节点名称、地区代码、系统、标签和分组均可搜索。按 Esc 清空搜索或关闭详情。
- 页首统计全部可见节点，网速只汇总在线节点。下方列表单独响应搜索与分组筛选。流量统计遵循节点的计费周期和流量计算类型。容量和速度按 1024 进位。
- 右上角刷新按钮同步节点清单和最新状态。默认每分钟更新一次节点清单，后台标签页暂停轮询。暂停动画不会停止采集。
- 探测目标依赖 Komari 的 Ping 任务。没有历史采样时，详情页会提示暂无数据。私有站点请通过 Komari 原生管理入口登录。

## 本地运行

使用 Node.js 22.12+ 和 npm。在项目目录执行以下命令。

```sh
npm ci
npm run dev
```

默认只在本地开发时使用 9 个模拟节点，页脚标明演示数据。生产包不包含演示模块。要在 PowerShell 中联调现有 Komari，可用以下命令启动开发服务，替换示例地址。该变量只决定开发代理，不会写入生产包。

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

## 接口要求

需要支持 [Komari JSON-RPC 接口](https://komari-document.pages.dev/dev/api) 及[自定义主题](https://komari-document.pages.dev/dev/theme)的服务端。

| 请求 | 用途 |
| --- | --- |
| GET /api/public | 站点名称和 theme_settings |
| POST /api/rpc2 · common:getNodes | 可见节点信息 |
| POST /api/rpc2 · common:getNodesLatestStatus | 实时负载、流量和 Ping 统计 |
| POST /api/rpc2 · common:getRecords | 单个节点历史负载记录 |

正式包使用同源接口，无需在前端填写 API 密钥。生产安装仍需在实际 Komari 实例上确认权限和接口版本。

## 版本管理

主分支为 `main`。建议在 `feat/功能名` 或 `fix/问题名` 分支开发，提交前运行 `npm test` 和 `npm run build`。推送到主分支或提交拉取请求后，GitHub Actions 会执行相同检查。

发布时同步更新 `package.json`、`package-lock.json` 和 `komari-theme.json` 的版本号，补充 [更新记录](./CHANGELOG.md)，在通过检查的提交上创建 `vX.Y.Z` 标签。将构建得到的安装包作为同名 Release 的附件上传。依赖、构建目录和安装包均不纳入 Git 源码历史。
