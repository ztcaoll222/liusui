import type { Row } from './board.ts'
import { money, NEXT_DAY_DROP, overtakeTime, reason } from './board.ts'
import { fraction } from './lottery.ts'
import { benchmarkById, douyin, kugou, type Game } from './catalog.ts'
import { calendarLinks } from './calendarLinks.ts'
import { club, debate, retreat } from './dispatches.ts'
import { MINUTE } from './time.ts'
import type { GameEvent } from './types.ts'

export interface Bulletin {
  game: Game
  at: number
  text: string
}

function choose(items: string[], key: string) {
  return items[Math.floor(fraction(key) * items.length)]
}

const featured = new Set(['genshin', 'hsr', 'wuwa'])

function storyPriority(id: string, seed: number) {
  // Exponential draws give a weighted order without duplicating games.
  const weight = featured.has(id) ? 5 : 1
  return -Math.log1p(-fraction(seed + id)) / weight
}

function gameStory(id: string, seed: number) {
  const lines = club[id]
  if (!featured.has(id) || lines.length < 3 || seed % 2 === 0) return choose(lines, id + seed)
  // Odd rounds skip both adjacent even picks so every visitor sees the same rotation.
  const previous = choose(lines, id + (seed - 1))
  const next = choose(lines, id + (seed + 1))
  return choose(lines.filter(line => line !== previous && line !== next), id + seed)
}

function leadStory(row: Row, slot: number) {
  const caption = row.updatedToday
    ? reason(row).replace('更新 + 换池', '新版本开池') + '后'
    : '在版本空窗期'
  return caption + '以 ' + money(Math.floor(row.amount / 10000)) + ' 万元领跑。' + choose([
    '酒保建议趁热截图，下一杯端上来时就不一定了。',
    '三位股东在酒馆发表获奖感言，摘下面具才发现是同一个人。',
    '正方开了香槟，反方点了重算。酒保把两笔都计入流水。',
    '愚者们已把喜报贴在酒馆门口，背面印着明日的讣告。',
    '记者问阿哈怎么看。祂又笑了一声，酒保给涨幅添了个零。',
    '酒馆左桌宣布流水能代表质量。右桌申请十分钟后再表决。',
  ], String(Math.floor(slot / 10)))
}

function raceStory(row: Row, now: number) {
  const { app, since } = row.passes[0]
  const endings: Record<string, string[]> = {
    douyin: [
      '恭喜各位股东。现在退出游戏去抖音发贺报，可能会资敌。',
      '酒馆已按小时结算战绩。反方要求改用工作日，并扣除午休。',
      '贺图刚发到抖音，财务就追了出来。谁给对面投的抖加？',
      '酒保正在核对秒表。赢的那桌按小时向上取整，输的那桌按天向下取整。',
    ],
    'tencent-video': [
      '股东要求提前看明天的榜。酒保说可以，得开超前点播。',
      '庆功宴开场前有九十秒广告。贵宾可提前五秒入席。',
    ],
    'netease-music': [
      '乐评区首条热评只有一句话，「你赢的那天，我刚好退坑」。',
      '股东把贺报设成了单曲循环，财务拒绝将播放次数计入复购。',
    ],
    iqiyi: [
      '庆功宴只开了半桌。另一半正在研究怎么把这份战报投到电视上。',
      '有股东申请跳过片尾。酒保说再等一下，明天的飞榜预告还没播。',
    ],
    kugou: [
      '酒馆刚响起一声「Hello，酷狗」，股东就把音量调到了最大。',
      '酒保把庆功曲切成了试听版。三十秒，够各位把图截完了。',
    ],
  }
  return '已超过' + app.name + '，连续领先' + overtakeTime(since, now) + '。'
    + choose(endings[app.id], app.id + Math.floor(now / (10 * MINUTE)))
}

export function bulletins(rows: Row[], now: number): Bulletin[] {
  if (!rows.length) return []
  const minute = Math.floor(now / MINUTE)
  const seed = Math.floor(minute / 5)
  const news: Bulletin[] = []
  const used = new Set<string>()
  const add = (row: Row, text: string) => {
    const n = news.length
    const age = n === 0 ? 0 : n === 1 ? 2 : 5 + (n - 2) * 4
    news.push({ game: row.game, at: n === 0 ? now : (minute - age) * MINUTE, text })
    used.add(row.game.id)
  }

  const challenger = rows.find(r => r.passes.length)
  const guard = rows.find(r => r.game.id === kugou.id)
  const blocked = rows.find(r => r.game.id === 'wuwa' && r.updatedToday && r.blockedBy?.id === kugou.id)
  if (guard && blocked && blocked.rank > guard.rank) {
    const line = choose([
      '股东急报「kg 拉了，连酷狗都打不过」。酒保核对了双方的首字母，郑重登记赛果「KG 负于 KG」。',
      '前方传来一句「kg 拉了，打不过酷狗」。后方要求提供录音，点开第一句就是「Hello，酷狗」。',
      '评论席痛批「kg 拉了，连酷狗都打不过」。分析师要求把战报里的 KG 写全，以免胜方认领败方的道歉信。',
    ], 'kg/' + seed)
    add(blocked, '止步第 ' + blocked.rank + ' 名。' + line)
  } else if (challenger) add(challenger, raceStory(challenger, now))
  else if (rows[0].game.id === douyin.id) {
    add(rows[0], '以 ' + money(Math.floor(rows[0].amount / 10000)) + ' 万元守住榜首。' + choose([
      '酒馆收到四份登顶喜报，经核查，四张图都从第二名开始。',
      '各家股东难得达成共识，今天只看游戏分榜。',
      '记者问榜一今天开了什么池，答曰「直播间许愿池」。',
    ], String(seed)))
  } else add(rows[0], leadStory(rows[0], minute))
  const falling = rows.filter(r => r.droppedToday)
  if (falling.length) {
    const f = falling[seed % falling.length]
    add(f, '昨收第 ' + f.closingRank + '，今报第 ' + f.rank + '。' + retreat[0])
  } else if (!rows.some(r => r.updatedToday)) {
    const onDuty = rows.find(r => !used.has(r.game.id) && !benchmarkById.has(r.game.id))
    if (onDuty) add(onDuty, '今日戏单暂空。原神、崩铁、绝区零和鸣潮轮流值班，昨晚飞走的免单。')
  }

  const team = rows.filter(r => club[r.game.id])
    .map(row => ({ row, priority: storyPriority(row.game.id, seed) }))
    .sort((a, b) => a.priority - b.priority)
  const themed = () => {
    const row = team.find(item => !used.has(item.row.game.id))?.row
    if (row) add(row, gameStory(row.game.id, seed))
    return Boolean(row)
  }
  const banter = () => {
    const pool = rows.filter(r => !used.has(r.game.id) && !benchmarkById.has(r.game.id))
    if (!pool.length) return
    const row = pool[Math.floor(fraction(seed + '/game/' + news.length) * Math.min(20, pool.length))]
    const unused = debate.filter(t => !news.some(n => n.text === t))
    add(row, choose(unused, seed + '/joke/' + news.length))
  }

  // First page always includes a game-specific joke and a cross-community debate.
  if (news.length < 2) banter()
  if (!themed()) banter()
  banter()
  for (let page = 1; page <= 3 && news.length < rows.length; page++) {
    const drop = falling.find(r => !used.has(r.game.id))
    if (drop) add(drop, '较昨收回落 ' + NEXT_DAY_DROP + ' 位。' + retreat[1 + ((page - 1 + seed) % (retreat.length - 1))])
    else banter()
    if (!themed()) banter()
    banter()
    if (!themed()) banter()
  }
  return news
}

export function sourceText(e: GameEvent) {
  if (e.source === 'apple') return '国区 App Store'
  if (e.source === 'manual') return '公告补录'
  if (e.source === 'official') return 'TapTap 官方公告'
  if (e.source === 'timeline') return '二游时间表'
  if (e.url) return '排期原文'
  if (e.id === 'pjsk') return '国服招募表'
  if (calendarLinks[e.id]?.includes('wiki')) return '卡池 Wiki'
  return '游戏公告'
}

export function sourceUrl(e: GameEvent, game: Game) {
  if (e.source === 'apple') return 'https://apps.apple.com/cn/app/id' + game.appId
  return e.url || calendarLinks[e.id] || 'https://github.com/EastMG/dsh-gacha-calendar'
}
