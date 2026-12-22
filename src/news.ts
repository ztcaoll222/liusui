import type { Row } from './board'
import { fraction, money } from './board'
import { type Game } from './catalog'
import { MINUTE, dayStart } from './time'
import type { GameEvent } from './types'

interface Bulletin {
  game: Game
  at: number
  text: string
}

const versionNotes = [
  '新版本已上线。经核实，安装包确有增加，流水同比例上调。',
  '版本更新通过验收，登顶手续已于开服前办妥。',
  '更新补偿已发放，按原价计入玩家消费意愿。',
  '新版本上线。项目组尚未报喜，本院决定代为报喜。',
]
const poolNotes = [
  '新卡池开启。已将「先垫十抽」列为非理性消费的先行指标。',
  '卡池轮换。上期没抽到的玩家，本期按回流用户统计。',
  '限定池开启，调查显示多数受访者只打算抽到出货为止。',
  '新池开放，首批「不抽」声明已进入历史修订阶段。',
]
const marketNotes = [
  '暂未发布流水喜报。考虑到闷声发财的可能，维持买入评级。',
  '一名月卡用户称自己是零氪。本院尊重其财务分类。',
  '社区出现「早就不玩了」的评论，连续签到天数暂未受影响。',
  '玩家表示已卸载。经了解，昨日下载的更新包尚在回收站。',
  '社区进入长草期，分析师已将草计入可再生资产。',
  '有玩家称「只充了个首充」。本院正在核对「个」的统计口径。',
  '群内连续出现三张十连双金截图，样本偏差已达到发布标准。',
  '有玩家声称「这是最后一单」。本院暂按月度固定支出处理。',
  '本轮调查未发现退坑玩家。调查地点为游戏内世界频道。',
  '大额充值样本已剔除群友转发的同一张截图，共剔除 47 次。',
  '评论区热度持续攀升。鉴于双方均未提供账本，暂按胜诉处理。',
  '「开服玩家」数量再创新高，已超过开服时的玩家数量。',
  '社区对流水口径存在分歧。经协调，双方均可截取有利部分。',
  '玩家普遍认为福利变好。样本仅含刚抽到当期角色的用户。',
  '未观察到明显下滑。为保持这一结论，纵轴已按需调整。',
  '玩家对新皮肤定价意见一致，均认为比下一套便宜。',
  '有玩家表示要给策划一点颜色看看，并购买了全套染色方案。',
  '新增一笔来自小号的消费。按独立设备认定为新生代用户。',
  '海外表现暂未纳入。待国内排名不利后，本院将恢复全球视野。',
  '本轮抽样未发现沉没成本，受访者称「都已经抽到这了」。',
]

function choose(items: string[], key: string) {
  return items[Math.floor(fraction(key) * items.length)]
}

export function bulletins(rows: Row[], now: number): Bulletin[] {
  const leaders = rows.filter(r => r.pinned)
  const slot = Math.floor(now / MINUTE)
  const time = slot * MINUTE
  const head = leaders[0] ?? rows[0]
  if (!head) return []
  const headline = leaders.length > 1
    ? '等 ' + leaders.length + ' 款产品同时登顶。先后顺序经抽签审议通过。'
    : leaders.length ? '凭' + (head.last?.kind === 'version' ? '版本更新' : '卡池轮换') + '登顶。榜首申请已获批，付款记录容后再议。'
      : '暂居榜首。模拟流水达 ' + money(Math.floor(head.amount / 10000)) + ' 万，误差不设上限。'
  const news = [{ game: head.game, at: time, text: headline }]
  const pool = rows.filter(r => r !== head && r.game.id !== head.game.id).slice(0, 20)
  if (pool.length) {
    const next = pool.splice(0, 1)[0]
    const notes = next.last && next.last.at >= dayStart(now) - 86_400_000
      ? next.last.kind === 'version' ? versionNotes : poolNotes
      : marketNotes
    news.push({ game: next.game, at: time - 2 * MINUTE, text: choose(notes, next.game.id + Math.floor(slot / 10)) })
  }
  for (let i = 0; i < 10 && pool.length; i++) {
    const key = String(slot - i * 4 - 5)
    const game = pool.splice(Math.floor(fraction(key) * pool.length), 1)[0].game
    const unused = marketNotes.filter(note => !news.some(n => n.text === note))
    news.push({ game, at: time - (5 + i * 4) * MINUTE, text: choose(unused, game.id + key) })
  }
  return news
}

export function sourceText(e: GameEvent) {
  if (e.source === 'apple') return '国区 App Store'
  if (e.source === 'manual') return '公告补录'
  if (e.source === 'official') return 'TapTap 官方公告'
  return e.source === 'timeline' ? '二游时间表' : '公告与 Wiki'
}

export function sourceUrl(e: GameEvent, game: Game) {
  if (e.source === 'apple') return 'https://apps.apple.com/cn/app/id' + game.appId
  return e.url || 'https://github.com/EastMG/dsh-gacha-calendar'
}
