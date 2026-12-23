import type { CalendarGame } from 'gacha-calendar-core'
import { byId, games } from '../src/catalog.ts'
import { DAY, dayStart } from '../src/time.ts'
import type { GameEvent, Source } from '../src/types.ts'

export const timelineUrl = 'https://www.gameg.site/'
export const appleUrl = 'https://itunes.apple.com/lookup?country=cn&id=' + games.map(g => g.appId).join(',')

const timelineIds = new Map(Object.entries({
  'genshin-impact': 'genshin',
  'honkai-star-rail': 'hsr',
  'zenless-zone-zero': 'zzz',
  'wuthering-waves': 'wuwa',
  'arknights-endfield': 'endfield',
  arknights: 'arknights',
  'neverness-to-everness': 'nte',
  'azur-lane': 'hl',
  'love-and-deepspace': 'love',
  'light-and-night': 'light',
  'reverse-1999': 'r1999',
  'duet-night-abyss': 'duet',
  'miracle-nikki': 'nikki3',
}))

export const poolIds = new Set([
  ...timelineIds.values(), 'bh2', 'bh3', 'wd', 'planet', 'zspms', 'uma-cn', 'bandori',
  'yslz', 'wxnn', 'nikki4', 'p5x', 'tof', 'hlr', 'yys', 'pjsk', 'ba-cn', 'fgo',
  'promilia', 'czn', 'wuhuamixin', 'kedr', 'bjhl', 'wqmt', 'cytq', 'reso', 'stellasora',
  'gf2', 'gachaparty',
])

interface AppleApp {
  trackId: number
  version: string
  currentVersionReleaseDate: string
  releaseDate: string
}

export function versions(results: AppleApp[], now: number): GameEvent[] {
  return games.flatMap(({ id, appId }) => {
    const app = results.find(r => r.trackId === appId)
    if (!app || !/^\d[\d.a-z() \-]{0,35}$/i.test(app.version)) return []
    const at = Date.parse(app.currentVersionReleaseDate)
    if (!Number.isSafeInteger(at) || at <= 0 || at > now || Date.parse(app.releaseDate) > now) return []
    return [{ id, kind: 'version', title: app.version, at, source: 'apple' } satisfies GameEvent]
  })
}

interface TimelineGame {
  region: { id: string }
  game: { id: string }
  versions?: TimelineGame['events']
  events: {
    typeId: string
    name: string
    start: number
    end: number
    periods?: { start: number, end: number }[]
    sources?: string[]
    timeCertainty?: { start?: string }
  }[]
}

const sites = new Set([
  'ys.mihoyo.com', 'sr.mihoyo.com', 'zzz.mihoyo.com', 'www.miyoushe.com',
  'mc.kurogames.com', 'ak.hypergryph.com', 'endfield.hypergryph.com', 'yh.wanmei.com',
  'dnabbs.yingxiong.com', 'deepspace.papegames.com', 'love.qq.com', 're.bluepoch.com', 'qjnn.qq.com',
  'www.bilibili.com', 'www.taptap.cn', 'www.biligame.com', 'wiki.biligame.com',
])

function link(url: string): boolean {
  if (typeof url !== 'string' || !URL.canParse(url) || url.length > 350) return false
  const u = new URL(url)
  return u.protocol === 'https:' && !u.username && !u.password && !u.port && sites.has(u.hostname)
}

function inWindow(start: number, end: number, now: number) {
  return Number.isSafeInteger(start) && Number.isSafeInteger(end) && end > start
    && start >= now - 75 * DAY && start <= now + 45 * DAY && end - start < 120 * DAY
}

function titleOf(input: string) {
  return String(input || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 100)
}

export function timelineEvents(html: string, now: number): GameEvent[] {
  const body = html.match(/<script\b[^>]*\bid=["']timeline-data["'][^>]*>([\s\S]*?)<\/script>/)?.[1]
  if (!body) throw Error('未找到国服时间表')
  const groups: TimelineGame[] = JSON.parse(body).groups
  const out: GameEvent[] = []
  for (const group of groups) {
    const id = timelineIds.get(group.game?.id)
    if (!id || group.region?.id !== 'cn') continue
    for (const event of [...group.events, ...(group.versions ?? [])]) {
      const kind = event.typeId === 'version' ? 'version' : 'pool'
      const certainty = event.timeCertainty?.start
      if (kind === 'version' ? certainty !== 'confirmed' : event.typeId !== 'banner' || certainty === 'estimated') continue
      const title = titleOf(event.name)
      if (!title) continue
      const url = event.sources?.find(link) ?? timelineUrl
      for (const period of event.periods?.length ? event.periods : [event]) {
        if (!inWindow(period.start, period.end, now)) continue
        out.push({
          id, at: period.start, kind, title, url, source: 'timeline',
          ...(certainty === 'confirmed' ? {} : { approximate: true }),
        })
      }
    }
  }
  if (!out.some(e => e.kind === 'pool')) throw Error('国服时间表没有可用排期')
  return out
}

export function calendarPools(records: Record<string, CalendarGame>, now: number): GameEvent[] {
  const out: GameEvent[] = []
  for (const [id, game] of Object.entries(records)) {
    if (!poolIds.has(id) || game.gachaStale || game.gachaFail) continue
    const items = game.gacha ?? []
    for (const item of items) {
      const { startTs: at, endTs: end } = item
      if (!at || !end || !inWindow(at, end, now) || (item.tz && item.tz !== 'Asia/Shanghai')) continue
      const name = titleOf(item.title)
      if (!name || /礼包|签到|任务招募|剧情开放|^开放期间$|招募券组合|月卡招募|^新手|欢迎回来/.test(name)) continue
      const show = titleOf(item.show ?? '')
      const title = (show && !name.includes(show) && show.length < 24 ? name + ' · ' + show : name).slice(0, 110)
      // Individual UP characters can repeat the primary announcement with
      // a synthesized clock time. Keep uncertainty from its original wording.
      const original = items.find(other => other.source === 'primary' && other.startTs === at)
      const raw = (original ?? item).raw ?? ''
      const approximate = !/\d[:：]\d{2}/.test(raw.split(/[~～]|\s-\s/)[0]) || /维护|更新后|开服后/.test(raw)
      out.push({ id, kind: 'pool', title, at, source: 'calendar', ...(approximate ? { approximate: true } : {}) })
    }
  }
  return out
}

// A primary row plus individual character rows can refer to the same opening.
// Prefer an explicit start from an announcement, then the calendar, then a less precise date.
function priority(event: GameEvent) {
  if (event.source === 'manual') return 10
  if (event.source === 'apple') return 8
  if (event.source === 'official') return event.approximate ? 2 : 6
  if (event.source === 'timeline') return event.approximate ? 1 : 5
  return event.approximate ? 2 : 3
}

export function mergeEvents(previous: GameEvent[], incoming: GameEvent[], refreshed: Set<Source>, now: number) {
  // A provider may partially succeed. Never clear a different game's unreached
  // opening just because an unrelated title got fresh data.
  const keyFor = (e: GameEvent) => [e.source, e.id, e.kind].join('/')
  const current = new Set(incoming.filter(e => refreshed.has(e.source)).map(keyFor))
  const old = previous.filter(e => {
    // Discard obsolete inferred dates when the matching official notice supplies
    // the correct opening day. Other historical events remain available.
    if (e.id === 'stellasora' && !e.url && e.source === 'calendar') {
      const title = e.title.match(/「[^」]+」/)?.[0]
      if (title && incoming.some(item => item.id === e.id && item.url
        && item.title.includes(title) && Math.abs(item.at - e.at) < 3 * DAY)) return false
    }
    return e.source !== 'manual' && (e.at <= now || !current.has(keyFor(e)))
  })
  const records = new Map<string, GameEvent>()
  const references = new Map<string, string>()
  for (const e of [...incoming, ...old]) {
    if (!byId.has(e.id)) continue
    if (e.kind === 'pool' && (e.at < now - 75 * DAY || e.at > now + 45 * DAY)) continue
    const key = [e.id, e.kind, dayStart(e.at)].join('/')
    if (e.source === 'timeline' && e.url && e.url !== timelineUrl && !references.has(key)) references.set(key, e.url)
    const existing = records.get(key)
    if (!existing || priority(e) > priority(existing)
      || (e.kind === 'version' && existing.source === e.source && e.at > existing.at)) {
      records.set(key, e)
    }
  }

  // Attribute the announcement even when the game-specific parser had a more precise time.
  for (const [key, url] of references) {
    const record = records.get(key)
    if (record?.source === 'calendar' && !record.url) records.set(key, { ...record, url })
  }

  // Keep older versions for the 24 h comparison, plus the current one even for infrequent updates.
  const latest = new Set<string>()
  return [...records.values()].sort((a, b) => b.at - a.at || a.id.localeCompare(b.id, 'en')).filter(e => {
    if (e.source !== 'apple') return true
    const keep = e.at >= now - 75 * DAY || !latest.has(e.id)
    latest.add(e.id)
    return keep
  })
}
