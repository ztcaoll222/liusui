import type { Game } from './catalog.ts'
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
  rank: number
  amount: number
}

export interface Row extends Quote {
  closingRank: number
  aboutToDrop: boolean
  history: number[]
  percent: number
}

export const tickAt = (ms: number) => Math.floor(ms / TICK) * TICK

// A stable draw for every visitor in the same time slot, independent of fetch order.
export function fraction(key: string) {
  let x = 2166136261
  for (let i = 0; i < key.length; i++) x = Math.imul(x ^ key.charCodeAt(i), 16777619)
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

function drift(key: string, time: number, span: number) {
  const part = time / span
  const i = Math.floor(part)
  const mix = part - i
  return fraction(key + i) * (1 - mix) + fraction(key + (i + 1)) * mix
}

function revenue(row: Quote, time: number, slot: number, groupSize: number) {
  const id = row.game.id
  const micro = drift(id + '/tick/', time, 21_000)
  const hour = drift(id + '/wave/', time, 29 * MINUTE)
  const cycle = drift(id + '/swing/', time, 5 * HOUR)
  const volume = 0.63 * cycle + 0.36 * hour + 0.01 * micro
  // Each member of the leading group owns a disjoint band. Everyone else stays below 25M.
  if (slot >= 0) {
    const step = 18_000_000 / Math.max(groupSize, 3)
    return 43_000_000 - step * (slot + 1) + volume * step * 0.95
  }
  const elapsed = row.last ? (time - row.last.at) / DAY : 100
  const base = 450_000 + 8_100_000 * fraction(id + '/base') ** 1.65
  return (base + 11_300_000 * Math.exp(-elapsed / 3.5)) * (0.66 + volume * 0.58)
}

function draw(rows: Quote[], time: number) {
  const key = Math.floor(time / DRAW) + '/'
  return rows.sort((a, b) => fraction(key + a.game.id) - fraction(key + b.game.id)
    || a.game.appId - b.game.appId)
}

export function quotesAt(games: Game[], events: GameEvent[], time: number): Quote[] {
  const today = dayStart(time)
  const byGame = new Map<string, Quote>()
  for (const game of games) {
    byGame.set(game.id, { game, rank: 0, amount: 0, updatedToday: false, updatedYesterday: false })
  }
  for (const event of events) {
    if (event.at > time) continue
    const row = byGame.get(event.id)
    if (!row) continue
    if ((row[event.kind]?.at ?? 0) < event.at) row[event.kind] = event
    if ((row.last?.at ?? 0) < event.at) row.last = event
    if (event.at >= today) row.updatedToday = true
    else if (event.at >= today - DAY) row.updatedYesterday = true
  }
  const rows = [...byGame.values()]
  const launches = rows.filter(r => r.updatedToday)
  const leaders = draw(launches.length
    ? launches
    : rows.filter(r => regulars.has(r.game.id) && !r.updatedYesterday), time)
  const closing = draw(rows.filter(r => r.updatedYesterday), today - 1)
  const falling = closing.filter(r => !r.updatedToday)
  for (const row of rows)
    row.amount = Math.round(revenue(row, time, leaders.indexOf(row), leaders.length))
  rows.sort((a, b) => b.amount - a.amount || a.game.appId - b.game.appId)

  // Reserve yesterday's closing rank + 10 before filling ordinary ranks. Keep
  // repeat launches in the previous draw so other games keep their exact offset.
  const slots: (Quote | undefined)[] = new Array(rows.length)
  leaders.forEach((row, i) => { slots[i] = row })
  let next = leaders.length
  falling.forEach((row, i) => {
    const target = closing.indexOf(row) + NEXT_DAY_DROP
    // When the cohorts overlap or reach the bottom, today's releases go first.
    const latest = rows.length - (falling.length - i)
    const index = Math.min(latest, Math.max(next, target))
    slots[index] = row
    next = index + 1
  })
  const reserved = new Set([...leaders, ...falling])
  const remaining = rows.filter(r => !reserved.has(r))
  let cursor = 0
  // Reuse the sorted amounts, including their live variation, in the new order.
  return rows.map(({ amount }, i) => {
    const row = slots[i] ?? remaining[cursor++]
    return { ...row, rank: i + 1, amount }
  })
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
  const tomorrow = dayStart(time) + DAY
  const relaunches = new Set(events.filter(e => e.at === tomorrow).map(e => e.id))
  const close = new Map(quotesAt(games, events, dayStart(time) - 1).map(row => [row.game.id, row.rank]))
  const before = new Map(quotesAt(games, events, time - HOUR).map(row => [row.game.id, row]))
  return quotesAt(games, events, time).map(row => {
    const previous = before.get(row.game.id)!
    return {
      ...row,
      closingRank: close.get(row.game.id)!,
      aboutToDrop: row.updatedToday && !relaunches.has(row.game.id),
      history: [...(history.get(row.game.id) ?? []), row.amount],
      percent: (row.amount / previous.amount - 1) * 100,
    }
  })
}

export function eventLabel(e: GameEvent) {
  return e.kind === 'version' ? '版本更新' : '卡池轮换'
}

export function reason(row: Quote) {
  if (!row.last) return '等待更新'
  const day = dayStart(row.last.at)
  if (row.pool && row.version && row.pool.at >= day && row.version.at >= day)
    return '更新 + 换池'
  return eventLabel(row.last)
}

export function searchGames(game: Game, input: string) {
  const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g, '')
  const query = simplify(input)
  if (input.trim() && !query) return false
  return [game.name, game.id, ...game.aliases.split(' ')].some(text => simplify(text).includes(query))
}

export const money = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format
export const signed = (amount: number) => (amount >= 0 ? '+' : '−') + Math.abs(amount).toFixed(2) + '%'
