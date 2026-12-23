import { benchmarkById, benchmarks, douyin, kugou, type Benchmark, type Game } from './catalog.ts'
import { douyinEnd, fraction, SINGLE_CHANCE, WUWA_MISS_CHANCE } from './lottery.ts'
import type { GameEvent } from './types.ts'
import { DAY, HOUR, MINUTE, dayStart } from './time.ts'

export const TICK = 3000
export const DRAW = 10 * MINUTE
export const NEXT_DAY_DROP = 10
export const POINTS = 48
const regulars = new Set(['genshin', 'hsr', 'zzz', 'wuwa'])

export interface Quote {
  game: Game
  version?: GameEvent
  pool?: GameEvent
  last?: GameEvent
  updatedToday: boolean
  updatedYesterday: boolean
  passes: Overtake[]
  blockedBy?: Benchmark
  rank: number
  amount: number
}

export interface Row extends Quote {
  closingRank: number
  droppedToday: boolean
  aboutToDrop: boolean
  history: number[]
  percent: number
}

export const tickAt = (ms: number) => Math.floor(ms / TICK) * TICK

function drift(key: string, time: number, span: number) {
  const part = time / span
  const i = Math.floor(part)
  const mix = part - i
  return fraction(key + i) * (1 - mix) + fraction(key + (i + 1)) * mix
}

function volume(id: string, time: number) {
  const micro = drift(id + '/tick/', time, 21_000)
  const hour = drift(id + '/wave/', time, 29 * MINUTE)
  const cycle = drift(id + '/swing/', time, 5 * HOUR)
  return 0.63 * cycle + 0.36 * hour + 0.01 * micro
}

function ordinaryScore(row: Quote, time: number) {
  const elapsed = row.last ? (time - row.last.at) / DAY : 100
  const base = 450_000 + 8_100_000 * fraction(row.game.id + '/base') ** 1.65
  return (base + 11_300_000 * Math.exp(-elapsed / 3.5)) * (0.66 + volume(row.game.id, time) * 0.58)
}

function draw(ids: string[], time: number) {
  const key = Math.floor(time / DRAW) + '/'
  return ids.sort((a, b) => fraction(key + a) - fraction(key + b) || (a < b ? -1 : a > b ? 1 : 0))
}

type Openings = Partial<Record<GameEvent['kind'], number>>
type Launches = Map<string, Openings>

export interface Overtake {
  app: Benchmark
  since: number
  until: number
}

type Challenge = Pick<Quote, 'passes' | 'blockedBy'>

function challenge(id: string, first: Openings, time: number, apps: Benchmark[]): Challenge {
  const start = Math.min(first.version ?? Infinity, first.pool ?? Infinity)
  const day = dayStart(start)
  if (id === 'wuwa' && apps.includes(kugou) && fraction('wuwa/kugou/' + day) < WUWA_MISS_CHANCE)
    return { passes: [], blockedBy: kugou }

  const combo = Math.max(first.version ?? Infinity, first.pool ?? Infinity)
  const won = apps.includes(douyin) && fraction('douyin/' + day + '/' + id) < SINGLE_CHANCE
  const singleEnd = won ? douyinEnd(id, start, time) : 0
  // A combo starts a new streak only when the game isn't already leading.
  const restart = apps.includes(douyin) && combo <= time && singleEnd <= combo
  const leadStart = restart ? combo : start
  const leadEnd = restart ? douyinEnd(id, combo, time) : singleEnd
  const passes: Overtake[] = []
  for (const app of apps) {
    if (app === douyin) {
      if (time < leadEnd) passes.push({ app, since: leadStart, until: leadEnd })
      continue
    }
    // Beating Douyin necessarily beats every lower app, even across midnight.
    const singleUntil = Math.max(singleEnd, Math.min(day + DAY, start + app.singleHours * HOUR))
    const comboUntil = combo <= time ? Math.min(day + DAY, combo + app.comboHours * HOUR) : 0
    const until = Math.max(leadEnd, singleUntil, comboUntil)
    if (time < until) passes.push({ app, since: combo <= time && singleUntil < combo ? combo : start, until })
  }
  return { passes }
}

// Start with the default app positions. Insert each active group just below
// the last app it hasn't passed, preserving its draw within that group.
function layout(size: number, apps: Benchmark[], launches: Launches, closing: Map<string, number>, time: number, yesterday?: Launches) {
  const races = new Map<string, Challenge>()
  for (const [id, first] of launches) races.set(id, challenge(id, first, time, apps))
  // Carry only a live Douyin streak. A new event today supersedes yesterday.
  if (yesterday && apps.includes(douyin)) {
    for (const [id, first] of yesterday) {
      if (launches.has(id)) continue
      const race = challenge(id, first, time, apps)
      if (race.passes[0]?.app === douyin) races.set(id, race)
    }
  }
  const groups = new Map<string, string[]>()
  for (const id of draw([...races.keys()], time)) {
    const target = races.get(id)!.passes[0]?.app.id ?? ''
    const group = groups.get(target) ?? []
    group.push(id)
    groups.set(target, group)
  }
  const falling = [...closing].filter(([id]) => !races.has(id))
  const slots = Array<string | undefined>(size - apps.length - races.size - falling.length).fill(undefined)
  for (const app of apps) slots.splice(app.baseRank - 1, 0, app.id)
  let next = 0
  for (const app of apps) {
    slots.splice(next, 0, ...groups.get(app.id) ?? [])
    next = slots.indexOf(app.id) + 1
  }
  slots.splice(next, 0, ...groups.get('') ?? [])
  // The map is in closing order. Inserting from the top preserves earlier drops
  // and shifts any app occupying a reserved rank, including #11 and #12.
  let firstFree = apps.length ? slots.indexOf(douyin.id) + 1 : launches.size
  for (const [id, rank] of falling) {
    const target = Math.min(slots.length, Math.max(firstFree, rank - 1 + NEXT_DAY_DROP))
    slots.splice(target, 0, id)
    firstFree = target + 1
  }
  return { slots, races }
}

function previousClose(size: number, apps: Benchmark[], days: Map<number, Launches>, today: number) {
  // A drop can shift another game's close. Replay only the unbroken run of
  // launch days ending yesterday. A streak lasts at most 24 hours, so an
  // earlier day's streak has expired by the following day's final millisecond.
  let day = today
  while (days.has(day - DAY)) day -= DAY
  const closing = new Map<string, number>()
  for (; day < today; day += DAY) {
    const launches = days.get(day)!
    const { slots } = layout(size, apps, launches, closing, day + DAY - 1)
    closing.clear()
    slots.forEach((id, index) => {
      if (id && launches.has(id)) closing.set(id, index + 1)
    })
  }
  return closing
}

// Independent app curves serve as bounds. Each game has a disjoint range
// between its two neighbors so an overtake always agrees with the amounts.
function price(rows: Quote[], time: number) {
  let above = 48_000_000
  let start = 0
  for (let i = 0; i <= rows.length; i++) {
    const app = i < rows.length ? benchmarkById.get(rows[i].game.id) : undefined
    if (i < rows.length && !app) continue
    const below = app ? (app.millions + 2 * volume(app.id, time)) * 1_000_000 : 300_000
    const step = (above - below) / (i - start + 1)
    for (let k = start; k < i; k++) {
      const offset = k - start + 1 + (0.5 - volume(rows[k].game.id, time)) * 0.9
      rows[k].amount = Math.round(above - step * offset)
    }
    if (app) rows[i].amount = Math.round(below)
    start = i + 1
    above = below
  }
}

export function quotesAt(games: Game[], events: GameEvent[], time: number): Quote[] {
  const today = dayStart(time)
  const byGame = new Map<string, Quote>()
  const days = new Map<number, Launches>()
  for (const game of games) {
    byGame.set(game.id, { game, rank: 0, amount: 0, updatedToday: false, updatedYesterday: false, passes: [] })
  }
  const apps = benchmarks.filter(app => byGame.has(app.id))
  for (const event of events) {
    if (event.at > time || benchmarkById.has(event.id)) continue
    const row = byGame.get(event.id)
    if (!row) continue
    if ((row[event.kind]?.at ?? 0) < event.at) row[event.kind] = event
    if ((row.last?.at ?? 0) < event.at) row.last = event
    const day = dayStart(event.at)
    const launches = days.get(day) ?? new Map<string, Openings>()
    const first = launches.get(event.id) ?? {}
    first[event.kind] = Math.min(first[event.kind] ?? Infinity, event.at)
    launches.set(event.id, first)
    days.set(day, launches)
  }

  const closing = previousClose(byGame.size, apps, days, today)
  const current = days.get(today) ?? new Map<string, Openings>()
  const { slots, races } = layout(byGame.size, apps, current, closing, time, days.get(today - DAY))
  const duty = current.size ? [] : draw([...regulars].filter(id => byGame.has(id) && !closing.has(id)), time)
  const reserved = new Set(slots)
  const ordinary: Quote[] = []
  for (const row of byGame.values()) {
    const id = row.game.id
    row.updatedToday = current.has(id)
    row.updatedYesterday = closing.has(id)
    const race = races.get(id)
    if (race) {
      row.passes = race.passes
      row.blockedBy = race.blockedBy
    }
    if (!reserved.has(id) && !duty.includes(id)) {
      row.amount = ordinaryScore(row, time)
      ordinary.push(row)
    }
  }
  ordinary.sort((a, b) => b.amount - a.amount || a.game.appId - b.game.appId)
  const queue = [...duty.map(id => byGame.get(id)!), ...ordinary]
  let cursor = 0
  const rows = slots.map((id, i) => {
    const row = id ? byGame.get(id)! : queue[cursor++]
    row.rank = i + 1
    return row
  })
  price(rows, time)
  return rows
}

export function pastDay(games: Game[], events: GameEvent[], time: number) {
  const history = new Map(games.map(game => [game.id, [] as number[]]))
  for (let n = POINTS; n > 0; n--) {
    const at = time - DAY * n / POINTS
    for (const { game, amount } of quotesAt(games, events, at)) history.get(game.id)!.push(amount)
  }
  return history
}

export function boardAt(games: Game[], events: GameEvent[], time: number, history: Map<string, number[]>): Row[] {
  const close = new Map(quotesAt(games, events, dayStart(time) - 1).map(row => [row.game.id, row.rank]))
  const before = new Map(quotesAt(games, events, time - HOUR).map(row => [row.game.id, row]))
  return quotesAt(games, events, time).map(row => {
    const previous = before.get(row.game.id)!
    const closingRank = close.get(row.game.id)!
    const droppedToday = row.updatedYesterday && !row.updatedToday && !row.passes.length
      && row.rank - closingRank === NEXT_DAY_DROP
    return {
      ...row,
      closingRank,
      droppedToday,
      aboutToDrop: droppedToday && row.rank === 11,
      history: [...(history.get(row.game.id) ?? []), row.amount],
      percent: (row.amount / previous.amount - 1) * 100,
    }
  })
}

export function eventLabel(e: GameEvent) {
  return e.kind === 'version' ? '版本更新' : '卡池轮换'
}

export function reason(row: Quote) {
  const app = benchmarkById.get(row.game.id)
  if (app) {
    if (app.id === douyin.id) return row.rank === 1 ? '守擂中' : row.rank - 1 + ' 款游戏超抖'
    return app.id === 'tencent-video' || app.id === 'iqiyi' ? '在线视频' : '在线音乐'
  }
  if (!row.last) return '等待更新'
  const day = dayStart(row.last.at)
  if (row.pool && row.version && row.pool.at >= day && row.version.at >= day)
    return '更新 + 换池'
  return eventLabel(row.last)
}

export function overtakeTime(since: number, now: number) {
  const minutes = Math.floor((now - since) / MINUTE)
  if (minutes < 1) return '不足 1 分钟'
  const hours = Math.floor(minutes / 60)
  return [hours && hours + ' 小时', minutes % 60 && minutes % 60 + ' 分钟'].filter(Boolean).join(' ')
}

export function searchGames(game: Game, input: string) {
  const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g, '')
  const query = simplify(input)
  if (input.trim() && !query) return false
  return [game.name, game.id, ...game.aliases.split(' ')].some(text => simplify(text).includes(query))
}

export const money = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format
export const signed = (amount: number) => (amount >= 0 ? '+' : '−') + Math.abs(amount).toFixed(2) + '%'
