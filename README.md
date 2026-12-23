# 水麦数据 · 二游流水榜

[打开流水榜](https://liusui.ztcaoll222.cn/) · [GitHub Pages 备用站](https://ztcaoll222.github.io/liusui/) · [查看更新任务](https://github.com/ztcaoll222/liusui/actions/workflows/update.yml) · [数据快照](https://ztcaoll222.github.io/liusui/data.json)

![水麦数据，假面愚者做账，阿哈对账。对不上就对了。](public/social.png)

欢迎光临世界尽头的酒馆。这份账由假面愚者轮流记，报喜和唱衰用的是同一支笔。

**同人恶搞，娱乐模拟。** 版本和开池时间有来源，流水金额、涨跌、曲线和快讯全部虚构。本站未接入支付、七麦或游戏厂商的营收数据。

## 统计口径

- 游戏在国区 App Store 发布新客户端、已确认的国服大版本上线，或者国服卡池到达已收录的开放时间，即可冲到当天榜首。日界线采用北京时间零点。
- 同日多款游戏一起登顶。每 10 分钟在当天更新的游戏之间重新抽签，抽签结果可能与上一次相同。更新和换池撞在同一款游戏身上也只占一席。
- 当天还没有任何更新或开池时，由原神、崩坏：星穹铁道、绝区零和鸣潮在前排随机轮值。昨日冲榜者按次日下滑规则处理。当日首个事件生效，轮值结束。
- **买量一停，连夜飞榜。** 「即将飞榜」只标记今日冲榜且明日零点要回落的游戏。昨天更新或换池的游戏，今天按昨晚收盘名次往后移 10 位。多次更新只算一次，今天有新动作则重新冲榜。若当天新游过多或榜尾空间不足，优先保证当天冲榜组，再按昨收顺序安排可用名次。买量说法是段子，不代表任何实际投放情况。
- 其余游戏按模拟金额补齐空位。箭头对比昨天的收盘名次。浏览器每 3 秒更新一次。相同排期和时刻产生相同结果，刷新网页不能重抽。
- 酒馆快讯按实时名次更新，包含社区梗改写和游戏专属台词。点「换一批」可以继续翻看，手机首屏也可以点开快讯。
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

[GitHub Actions](.github/workflows/update.yml) 在每小时第 12、42 分钟、推送 main 分支及手动触发时运行。工作流读取最近的线上快照，合并新记录并校验，只发布 `dist/` 到 GitHub Pages。仓库里的初始快照用于首次部署和离线回退，日常采集不往 main 分支写提交。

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
