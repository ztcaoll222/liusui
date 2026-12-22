import { setTimeout as wait } from 'node:timers/promises'
import { DAY, HOUR, dayStart } from '../src/time.ts'
import type { GameEvent } from '../src/types.ts'

// Public, mainland game forums. Only posts in the official announcement feed are eligible.
export const forums: Record<string, number> = {
  "bandori": 67848,
  "nikki4": 84851,
  "tof": 192675,
  "hlr": 173797,
  "yys": 12492,
  "czn": 759688,
  "wuhuamixin": 190417,
  "kedr": 718446,
  "pengpeng": 746164,
  "gachaparty": 236096,
  "ddlezj": 755194,
  "beyond": 364144,
  "producer": 55307,
  "yuan": 239090,
  "nikke": 737341,
  "snowbreak": 222089,
  "aether": 213181,
  "silver": 754910,
  "duet": 388717,
  "cross": 176085,
  "princess": 139421,
  "ensemble": 183321,
  "epic7": 262162,
  "silver-blood": 730205
}

interface Post {
  title: string
  body: string
  date: number
  url: string
}

function plain(s: string) {
  return s.replace(/<[^>]*>/g, ' ').replaceAll('&amp;', '&').replace(/&nbsp;|\s+/g, ' ').trim()
}

export function announcements(html: string, now: number): Post[] {
  const posts: Post[] = []
  if (!/<title[^>]*>[^<]*官方公告/.test(html)) return []
  for (const card of html.split('moment-card__time').slice(1)) {
    const timestamp = card.slice(0, 120).match(/title="(\d{4}\/\d{2}\/\d{2})/)?.[1]
    if (!timestamp) continue
    const date = Date.parse(timestamp.replaceAll('/', '-') + 'T00:00:00+08:00')
    if (!date || date < now - 60 * DAY || date > now + DAY) continue
    const content = card.match(/<a [^>]*moment-article__link[^>]*href="\/moment\/(\d+)[^"]*"[^>]*>([\s\S]+?)<\/a>/)
    const title = content?.[2].match(/itemprop="name"[^>]*>([^]*?)<\/span>/)?.[1]
    if (content && title) posts.push({
      title: plain(title).slice(0, 82), body: plain(content[2]), date,
      url: 'https://www.taptap.cn/moment/' + content[1],
    })
  }
  return posts
}

const stamp = /(?:(20\d\d)[年/-])?(\d{1,2})[月/-](\d{1,2})日?(?:[(（]周.[)）])?(?:(?:上午|早上|凌晨)?(\d{1,2})[:：](\d{2})|((?:热?更新|维护)(?:完成|结束)?后))/
function start(date: RegExpMatchArray, posted: number) {
  const [, y, m, d, h, min] = date
  const year = new Date(posted + 8 * HOUR).getUTCFullYear()
  const years = y ? [+y] : [year - 1, year, year + 1]
  const candidates = years.map(n =>
    n + '-' + m.padStart(2, '0') + '-' + d.padStart(2, '0') + 'T' + (h ?? '12').padStart(2, '0')
    + ':' + (min ?? '00') + ':00+08:00')
  const times = candidates.map(s => Date.parse(s)).filter(t => t >= posted - 8 * DAY && t <= posted + 35 * DAY)
  return times.find(t => new Date(t + 8 * HOUR).getUTCDate() === Number(d))
}

// Require both an unambiguous gacha phrase and an opening time, never a post timestamp alone.
const gacha = /卡池|动员池|许愿树.*?(?:SSR|羁绊)|限时(?:招募|招集|共鸣|检索|祈愿|感应|召唤|契约)|招募(?:预告|！|Stage)|复刻招募|特殊招募|扭蛋(?:招募|登场)|精选扭蛋|限时概率上升|概率(?:提升|UP)活动|限定.*?侧影感召|画廊(?:复刻|开启)|UP召唤|限时寻访|限时访求|精准扩充|限时跃迁|概率提升召唤|限时观测|限时邂逅|限定召唤|召唤活动|限时凭依|限定探索|限时密探|限时心迹|限时研习|招集活动|限时唤醒|特选扭蛋/i
const blocked = /礼包|周边|抽奖名单|抽奖结果|最后一天|即将结束|临近结束|剩余时间|活动倒计时|维护补偿|剧情故事|角色攻略|玩法攻略|一图流|有奖活动|日服|国际服|测试服|陪伴服|跃迁服/
const ranges = /(?:开放|持续|招募|活动|招集|召唤|举办|祈愿|感召|画廊)时间[:：✦◇】]*|(?:招募|招集|卡池|感召)期间[:：]*/

export function postEvents(id: string, posts: Post[], now: number): GameEvent[] {
  const out: GameEvent[] = []
  for (const post of posts) {
    if (blocked.test(post.title)) continue
    const body = post.body.replace(/\s+/g, '')
    function add(at: number | undefined, title: string, approximate: boolean) {
      if (!at || at < now - 60 * DAY || at > now + 40 * DAY) return
      out.push({ id, title, source: 'official', url: post.url, at, kind: 'pool', ...(approximate ? { approximate } : {}) })
    }
    // Some official announcements contain multiple independent pools or maintenance sections.
    if (id === 'ddlezj') {
      for (const m of body.matchAll(/((?:指定精选使徒|精选卡片扭蛋|全新使徒|全新卡片扭蛋)(?:【[^】]{1,28}】)?(?:限时概率上升)?)活动时间[:：](.{8,36})/g)) {
        const match = m[2].match(stamp)
        if (match) add(start(match, post.date), m[1], Boolean(match[6]))
      }
      continue
    }
    if (id === 'czn' && /营救概率提升活动/.test(body)) {
      const match = body.match(/主战员「([^」]+)」将于(\d{1,2})月(\d{1,2})日正式登场，战员营救概率提升活动将同步开启/)
      const update = posts.find(p => /更新公告/.test(p.title))?.body.replace(/\s+/g, '')
      const end = update?.match(/更新时间[:：][^~～]{8,22}[~～](20\d\d\/\d+\/\d+\d{2}:\d\d)/)?.[1]?.match(stamp)
      if (match && end && +end[2] === +match[2] && +end[3] === +match[3])
        add(start(end, post.date), '战员营救 · ' + match[1], true)
      continue
    }
    if (id === 'gachaparty') {
      const match = body.match(/限定学员自选复刻「([^」]+招募)」现已上线/)
      if (match) {
        const update = posts.find(p => /热更新公告/.test(p.title) && p.date === post.date)
        const activation = update?.body?.replace(/\s+/g, '').match(/活动时间[:：](20\d\d-\d\d-\d\d)热更新后/)
        if (activation && dayStart(Date.parse(activation[1])) === post.date)
          add(post.date + 12 * HOUR, match[1], true)
      }
      continue
    }
    if (id === 'duet' && /参与编织.{0,30}本期心意外观/.test(body)) {
      const date = body.split('活动时间')[1]?.match(stamp)
      if (date) add(start(date, post.date), post.title.split('|')[0].trim() + ' · 外观编织', false)
      continue
    }
    if (id === 'hlr') {
      const gallery = body.match(/【(\[[^\]]+\]画廊复刻)】(.{7,29})/)
      if (gallery) {
        const date = gallery[2].match(stamp)
        if (date) add(start(date, post.date), gallery[1], true)
        continue
      }
    }
    if (id === 'beyond' && /限定【世界】侧影感召正式开放/.test(body)) {
      const date = body.match(stamp)
      if (date) add(start(date, post.date), post.title.slice(0, 55) + ' · 侧影感召', Boolean(date[6]))
      continue
    }
    if (!gacha.test(post.title) && !/限时宣告卡池|特殊招募开放时间|限定卡池内容|限定招募开启|卡池开放时间/.test(body)) continue
    const window = body.split(ranges)[1] ?? ''
    const date = window.slice(0, 34).match(stamp)
    if (!date || (date.index ?? 0) > 4) continue
    add(start(date, post.date), post.title.replace(/^【公告】/, ''), !!date[6])
  }
  return out
}

export function fullText(html: string) {
  const json = html.match(/<script[^>]*data-hid="moment-ld-json"[^>]*>([\s\S]*?)<\/script>/)?.[1]
  if (!json) return ''
  const article = JSON.parse(json)
  return typeof article.text === 'string' ? article.text.slice(0, 12000) : ''
}

export async function readOfficial(now: number) {
  const events: GameEvent[] = []
  let feeds = 0
  async function get(url: string) {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(9000), redirect: 'error',
      headers: { 'User-Agent': 'Liusui/1.0 (+https://github.com/ztcaoll222/liusui)' },
    })
    if (!response.ok) throw Error(String(response.status))
    return response.text()
  }

  for (const [id, forum] of Object.entries(forums)) {
    await wait(1200)
    try {
      const html = await get('https://www.taptap.cn/app/' + forum + '/topic?type=official')
      if (!html.includes('官方公告')) continue
      feeds++
      const posts = announcements(html, now)
      if (id === 'ddlezj') {
        const update = posts.find(post => post.title.includes('活动更新一览'))
        if (update) {
          await wait(1200)
          update.body = fullText(await get(update.url)) || update.body
        }
      }
      events.push(...postEvents(id, posts, now))
    } catch (e) {
      if (e instanceof Error && ['403', '429'].includes(e.message)) break
    }
  }
  console.log('成功读取官方公告栏目', feeds, '/', Object.keys(forums).length)
  return events
}
