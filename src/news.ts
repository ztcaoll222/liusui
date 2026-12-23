import type { Row } from './board.ts'
import { fraction, money, NEXT_DAY_DROP, reason } from './board.ts'
import type { Game } from './catalog.ts'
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

export function bulletins(rows: Row[], now: number): Bulletin[] {
  if (!rows.length) return []
  const minute = Math.floor(now / MINUTE)
  const seed = Math.floor(minute / 5)
  const news: Bulletin[] = []
  const used = new Set<string>()
  const add = (row: Row, text: string) => {
    const n = news.length
    const age = n === 0 ? 0 : n === 1 ? 2 : 5 + (n - 2) * 4
    news.push({ game: row.game, at: (minute - age) * MINUTE, text })
    used.add(row.game.id)
  }

  add(rows[0], leadStory(rows[0], minute))
  const falling = rows.filter(r => r.updatedYesterday && !r.updatedToday && r.rank - r.closingRank === NEXT_DAY_DROP)
  if (falling.length) {
    const f = falling[seed % falling.length]
    add(f, '昨收第 ' + f.closingRank + '，今报第 ' + f.rank + '。' + retreat[0])
  } else if (!rows.some(r => r.updatedToday) && rows.length > 1) {
    add(rows[1], '今日戏单暂空。原神、崩铁、绝区零和鸣潮轮流值班，昨晚飞走的免单。')
  }

  const team = rows.filter(r => club[r.game.id])
    .sort((a, b) => fraction(seed + a.game.id) - fraction(seed + b.game.id))
  const themed = () => {
    const row = team.find(r => !used.has(r.game.id))
    if (row) add(row, choose(club[row.game.id], row.game.id + seed))
    return Boolean(row)
  }
  const banter = () => {
    const pool = rows.filter(r => !used.has(r.game.id))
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
