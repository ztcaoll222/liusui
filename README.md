# 水麦数据 · 二游流水榜

[打开流水榜](https://liusui.ztcaoll222.cn/) · [GitHub Pages 备用站](https://ztcaoll222.github.io/liusui/) · [查看更新任务](https://github.com/ztcaoll222/liusui/actions/workflows/update.yml) · [数据快照](https://ztcaoll222.github.io/liusui/data.json)

![水麦数据，假面愚者做账，阿哈对账。对不上就对了。](public/social.png)

欢迎光临世界尽头的酒馆。这份账由假面愚者轮流记，报喜和唱衰用的是同一支笔。

**同人恶搞，娱乐模拟。** 版本和开池时间有来源，流水金额、涨跌、曲线和快讯全部虚构。本站未接入支付、七麦或游戏厂商的营收数据。

## 统计口径

- 国区 App Store 发版、已确认的国服大版本上线或已收录的国服卡池开放都会触发冲榜。以北京时间自然日为准，每款游戏当天的首次发版和首次开池各算一次。重复公告和同类卡池不重新计时。
- 抖音、腾讯视频、网易云音乐、爱奇艺、酷狗音乐默认排在第 1、4、9、11、12 名。冲榜游戏插入它所超过的最高一档，同档每 10 分钟抽签排一次，后续应用自然顺延。守榜应用不参与版本采集、换池和次日飞榜。
- 鸣潮先过酷狗这一关。每个冲榜日有 20% 的概率止步酷狗之后，未过关就直接结束当日挑战。只有实际排在酷狗之后且当日挑战失败，酒馆才会播报这条专属快讯。
- 通过首关的鸣潮和其他游戏，单独发版或换池有 25% 的机会超抖 3 小时。同一天凑齐两项，尚未领先或已中断的游戏从第二项开始超抖，正在领先的不重复起表。
- 超抖按连续领先的累计时长分为 3、6、12、24 小时四档。满 3 小时有 80% 概率续至 6 小时。满 6、12 小时时，各自从零到上一次续档概率之间均匀随机扣减，再独立抽签。失败立即停止，最长 24 小时。每轮以游戏和起始时刻固定结果。
- 超腾讯视频、网易云音乐、爱奇艺的基础时限分别为 2、4、6 小时，超酷狗持续到零点。同日凑齐两项，从第二项起分别按 4、8、12 小时和到零点计算。只要仍在超抖，就会继续领先全部四款应用。
- 当天还没有任何更新或开池时，由原神、星铁、绝区零和鸣潮在前排的游戏席随机轮值，不计超车。昨日冲榜者按次日下滑规则处理。当日首个事件生效，轮值结束。
- **买量一停，连夜飞榜。** 昨天更新或换池的游戏，今天按昨晚收盘名次往后移 10 位。跨零点仍在超抖的游戏，本轮结束后再按昨收回落。只有昨天冲榜收在第 1 名、今天实际回落到第 11 名的游戏才显示「即将飞榜」。多次更新只算一次，今天有新动作则撤下标签并重新冲榜。若同时超抖的游戏过多或榜尾空间不足，优先保证超抖组，再按昨收顺序安排可用名次。买量说法是段子，不代表任何实际投放情况。
- 其余游戏按模拟热度补齐空位，金额随相邻守榜应用的区间波动。箭头对比昨天的收盘名次。浏览器每 3 秒更新一次。相同排期和时刻产生相同结果，刷新网页不能重抽。
- 酒馆快讯按实时名次更新，每 5 分钟轮换一次梗。抽取专属台词时，原神、崩坏：星穹铁道、鸣潮各自的权重是其他单款游戏的 5 倍，仍随机出场。三款游戏的专属台词不会在相邻两轮重复。点「换一批」可以继续翻看，手机首屏也可以点开快讯。
- 可暂停、搜索别名、关注游戏，点击任意一行能查看过去 24 小时的模拟走势和事件来源。关注保存在本机浏览器。战报记录点击瞬间的全榜前十，图片和文字均带有虚构声明。

## 真实数据与局限

收录范围见 [游戏清单](src/catalog.ts)。国区版本来自 Apple Lookup 的 `currentVersionReleaseDate`，该时间与实际开服时间可能不同。客户端未变的普通热修不会触发版本登顶。

| 渠道 | 获取内容 | 计划频率 |
| --- | --- | --- |
| [Apple Lookup](https://performance-partners.apple.com/search-api) | 批量读取版本号、发布时间 | 半小时 |
| [二游版本活动时间表](https://www.gameg.site/) | 国服卡池、已确认的大版本时间与公告链接 | 半小时 |
| [gacha-calendar-core](https://github.com/EastMG/dsh-gacha-calendar) | 游戏官网、公告、Wiki 的卡池时间 | 约两小时 |
| [TapTap 官方公告栏目](https://www.taptap.cn/) | 补查缺失的国服招募等排期 | 约六小时 |

公开排期有延迟、漏收及改期的可能。部分公告只写「更新后」，采用预计维护结束时间或当日中午，页面标为「约」。没有可用排期时不推算固定周期。实际活动以游戏内公告为准。

## 构建与发布

使用 Node.js 24.12 或以上版本和项目固定的 pnpm。克隆后已有一份快照，可以直接开发。

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

```sh
pnpm sync          # 联网刷新 public/data.json
pnpm test          # 排序、排期提取和快照校验
pnpm build         # Vue 类型检查与 Vite 生产构建
pnpm exec playwright install chromium firefox webkit
pnpm test:e2e      # 使用本地预览站验证构建结果
```

[GitHub Actions](.github/workflows/update.yml) 计划在每小时第 9、39 分钟运行，也可通过推送 main 分支或手动触发。工作流读取最近的线上快照，合并新记录并校验，只发布 `dist/` 到 GitHub Pages。仓库里的初始快照用于首次部署和离线回退，日常采集不往 main 分支写提交。

GitHub 可能延迟定时任务。打开的网页每 5 分钟检查一次新快照，已知的未来卡池到点即可触发。部分来源故障时沿用已有记录，全部来源都失败则保留上次部署。若公开仓库长时间无活动导致定时任务停用，可在 Actions 中重新启用并手动运行。

部署到自己的仓库时，选择 **Settings → Pages → GitHub Actions**，检查仓库地址和分享封面地址。工作流使用内置的 GitHub 身份，不需要配置个人令牌。

## Docker 部署

[主站](https://liusui.ztcaoll222.cn/) 使用 [Compose](compose.yaml) 运行。主机 Caddy 负责 HTTPS，回源到本机端口。静态站和数据同步分别在两个无特权容器里运行。

数据容器每 5 分钟检查公开 Pages 快照，校验格式、时间与游戏清单，通过后原子替换。容器按渠道补查过期数据。版本和汇总日历的阈值是 1 小时，游戏公告与 Wiki 为 2.5 小时，TapTap 为 6.5 小时。静态页面代码的发布独立于数据同步。参见 [部署和回滚](deploy/README.md)。

## 维护

- 增加游戏时，在 [catalog.ts](src/catalog.ts) 添加国区 App ID、名称和别名。图标外链在 [icons.json](src/icons.json)，加载失败时会显示游戏简称。
- 国服排期映射和合并规则在 [sources.ts](scripts/sources.ts)，公告解析在 [announcements.ts](scripts/announcements.ts)。
- 需要补录时，在 [overrides.json](scripts/overrides.json) 填入含 `id`、`kind`（`pool`）、`at`（Unix 毫秒）、`title`、`source`（`manual`）和 `url`（HTTPS 公告链接）的对象。补录优先于同日的自动记录。
- 原创像素插画由 [illustrate.py](tools/illustrate.py) 生成，使用 Python 和 Pillow。开发服务器运行时可执行 `node tools/social.mjs` 生成分享封面。

## 双许可

本项目的原创部分可任选 [AGPL-3.0-only](LICENSES/AGPL-3.0-only.txt) 或 [MITNC-1.0（MIT + NO CLAUDE）](LICENSES/LicenseRef-MITNC-1.0.txt)。两种授权相互独立，详见 [LICENSE](LICENSE)。外部数据、商标、游戏图标、字体和依赖见 [NOTICE.md](NOTICE.md)。
