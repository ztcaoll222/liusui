import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DRAW, TICK, boardAt, pastDay, quotesAt, reason, searchGames, tickAt } from '../src/board.ts'
import { games } from '../src/catalog.ts'
import { DAY, HOUR, dayStart } from '../src/time.ts'
import type { GameEvent } from '../src/types.ts'

const midnight = Date.parse('2026-03-02T00:00:00+08:00')
const at = midnight + 12 * HOUR
const active = games.slice(0, 6)
function event(i: number, when = at, kind: GameEvent['kind'] = 'version'): GameEvent {
  return { id: active[i].id, kind, at: when, source: kind === 'pool' ? 'calendar' : 'apple', title: '1.0' }
}

test('Beijing day boundaries do not depend on host time zone', () => {
  assert.equal(dayStart(midnight - 1), midnight - DAY)
  assert.equal(dayStart(midnight), midnight)
  assert.equal(dayStart(midnight + DAY - 1), midnight)
  assert.equal(dayStart(Date.parse('2026-03-01T22:00:00Z')), midnight)
})

test('a new version leads as soon as its timestamp is reached', () => {
  const events = [event(1, at - DAY), event(2, at + 100), event(5)]
  assert.ok(quotesAt(active, events, at - 1).every(r => !r.updatedToday))
  const rows = quotesAt(active, events, at)
  assert.equal(rows[0].game.id, active[5].id)
  assert.equal(rows[0].updatedToday, true)
  assert.equal(rows.filter(r => r.updatedToday).length, 1)
  assert.equal(rows.find(r => r.game.id === active[2].id)?.version, undefined)
})

test('an announced pool alone triggers at its opening, including on an already-open page', () => {
  const events = [event(2, at - 18 * DAY), event(2, at, 'pool')]
  const before = quotesAt(active, events, at - 1)
  assert.equal(before.find(r => r.game.id === active[2].id)?.pool, undefined)
  const [lead] = quotesAt(active, events, at)
  assert.equal(lead.game.id, active[2].id)
  assert.equal(reason(lead), '卡池轮换')
  assert.equal(lead.version?.at, at - 18 * DAY)
  assert.equal(lead.updatedToday, true)
  assert.equal(quotesAt(active, events, midnight + DAY - 1)[0].updatedToday, true)
  assert.equal(quotesAt(active, events, midnight + DAY)[0].updatedToday, false)
})

test('coincident releases, duplicate pools and a dual trigger yield one contiguous leading group', () => {
  const events = [event(1, midnight), event(3, midnight + 1, 'pool'), event(3, at, 'pool'),
    event(1, at - 2, 'pool'), event(4), event(4), event(2, at + HOUR)]
  const expected = [1, 3, 4].map(i => active[i].id).sort()
  const rows = quotesAt(active, events, at)
  assert.equal(rows.length, active.length)
  assert.deepEqual(rows.slice(0, 3).map(r => r.game.id).sort(), expected)
  assert.equal(rows.filter(r => r.updatedToday).length, 3)
  assert.equal(reason(rows.find(r => r.game.id === active[1].id)!), '更新 + 换池')
  assert.equal(rows.find(r => r.game.id === active[3].id)?.pool?.at, at)
})

test('draws agree across clients, vary across slots and never spill out of the top group', () => {
  const events = [event(1), event(3, at, 'pool'), event(4)]
  const orders = new Set<string>()
  const ids = (time: number, list = active) => quotesAt(list, events, time).slice(0, 3).map(r => r.game.id)
  for (let i = 0; i < 30; i++) {
    const time = at + i * DRAW
    const order = ids(time)
    assert.deepEqual(order, ids(time + DRAW - 1, [...active].reverse()))
    assert.equal(new Set(order).size, 3)
    orders.add(order.join('/'))
  }
  assert.ok(orders.size >= 4)
})

test('the simulation is shared, advances every three seconds, and all values agree with the rank', () => {
  const events = games.map((g, i) => ({ ...event(0, i % 2 ? at : midnight - 1), id: g.id }))
  assert.equal(tickAt(at + TICK - 1), at)
  const history = pastDay(games, events, at)
  const quotes = boardAt(games, events, at, history)
  const later = boardAt(games, events, at + TICK, history)
  assert.deepEqual(quotes, boardAt(games, events, at, history))
  assert.notEqual(quotes[0].amount, later[0].amount)
  assert.ok(quotes.every((r, i) => r.rank === i + 1 && (!i || r.amount <= quotes[i - 1].amount)))
  assert.ok(quotes.every(r => r.amount > 0 && r.history.at(-1) === r.amount && r.history.length === 49))
  assert.ok(quotes.every(r => Number.isFinite(r.percent)))
  assert.equal(quotes.filter(r => r.updatedToday).length, Math.floor(games.length / 2))
})

test('ordinary games are sorted by simulated amount and cannot overtake today’s releases', () => {
  const events = [event(0), event(1, midnight - 1), event(4, midnight - 2)]
  for (let index = 0; index < 70; index++) {
    const rows = quotesAt(games, events, at + DRAW * index)
    assert.equal(rows[0].game.id, active[0].id)
    assert.ok(rows.every((r, i) => i === 0 || r.amount <= rows[i - 1].amount))
  }
})

test('Chinese initials, names without punctuation, and case-insensitive aliases work', () => {
  assert.ok(searchGames(active[1], '星铁'))
  assert.ok(searchGames(active[1], ' 崩坏星穹铁道 '))
  assert.ok(searchGames(active[2], 'ZZZ'))
  assert.ok(!searchGames(active[2], '原神'))
  assert.ok(!searchGames(active[2], '!'))
})

test('yesterday’s version or pool moves down ten from the closing draw all day, once per title', () => {
  const list = [event(0, midnight - DAY), event(2, midnight - 200, 'pool'), event(1, midnight - 1),
    event(1, midnight - HOUR, 'pool'), event(3, at), event(4, at, 'pool')]
  const yesterday = quotesAt(games, list, midnight - 1)
  for (const time of [midnight, at - 1, at, at + 3 * HOUR, midnight + DAY - 1]) {
    const current = boardAt(games, list, time, new Map())
    assert.equal(current.filter(r => r.updatedYesterday).length, 3)
    for (const old of yesterday.slice(0, 3)) {
      const r = current[old.rank + 9]
      assert.equal(r.game.id, old.game.id)
      assert.equal(r.closingRank, old.rank)
      assert.equal(r.rank - r.closingRank, 10)
    }
    assert.equal(current.filter(r => r.updatedToday).length, time >= at ? 2 : 0)
    assert.ok(current.every((r, i) => r.rank === i + 1 && (!i || r.amount <= current[i - 1].amount)))
  }
  assert.ok(!quotesAt(games, list, midnight + DAY).find(r => r.game.id === active[0].id)!.updatedYesterday)
})

test('a new launch today supersedes the ten-place drop without moving the other closing offsets', () => {
  const list = [event(2, midnight - 5), event(1, midnight - 2, 'pool'), event(1, at)]
  const current = boardAt(games, list, at, new Map())
  assert.equal(current[0].game.id, active[1].id)
  const other = current.find(r => r.game.id === active[2].id)!
  assert.equal(other.rank, other.closingRank + 10)
  assert.equal(new Set(current.map(r => r.game.id)).size, games.length)
})

test('small catalogs and extreme simultaneous releases retain every game and honor new releases first', () => {
  const list = [event(1, midnight - DAY), event(2, midnight - 1, 'pool'), event(3), event(4), event(5)]
  const small = quotesAt(active, list, at)
  assert.ok(small.slice(0, 3).every(r => r.updatedToday))
  assert.ok(small.slice(-2).every(r => r.updatedYesterday))
  assert.equal(new Set(small.map(r => r.game.id)).size, active.length)
  const all = games.map((g, i) => ({ ...event(1, i < 35 ? at : midnight - 1), id: g.id }))
  const crowded = quotesAt(games, all, at)
  assert.equal(crowded.length, games.length)
  assert.ok(crowded.slice(0, 35).every(r => r.updatedToday))
  assert.ok(crowded.slice(35).every(r => r.updatedYesterday))
})

test('on empty days only the four regulars lead in a shared draw, without false update or drop labels', () => {
  const four = ['genshin', 'hsr', 'zzz', 'wuwa'].sort()
  const order = new Set<string>()
  const events = [event(4, at + HOUR, 'pool')]
  for (let slot = 0; slot < 6; slot++) {
    const now = at + slot * DRAW
    const rows = boardAt(games, events, now, new Map())
    const front = rows.slice(0, 4).map(r => r.game.id)
    assert.deepEqual(front.slice().sort(), four)
    assert.ok(rows.every((r, i) => !r.updatedToday && !r.aboutToDrop && (!i || r.amount <= rows[i - 1].amount)))
    assert.deepEqual(front, quotesAt([...games].reverse(), events, now + DRAW - 1).slice(0, 4).map(r => r.game.id))
    order.add(front.join('/'))
  }
  assert.ok(order.size > 1)
  const rows = boardAt(games, events, at + HOUR, new Map())
  assert.equal(rows[0].game.id, active[4].id)
  assert.equal(rows.filter(r => r.aboutToDrop).length, 0)
})

test('yesterday’s launch takes precedence over regular duty until the next release', () => {
  const list = [event(0, midnight - 1), event(1, midnight - 100), event(0, at + HOUR, 'pool')]
  const rows = boardAt(games, list, at, new Map())
  assert.deepEqual(rows.slice(0, 2).map(r => r.game.id).sort(), ['wuwa', 'zzz'])
  assert.deepEqual(rows.filter(r => r.aboutToDrop).map(r => [r.closingRank, r.rank]), [[1, 11]])
  for (const id of ['genshin', 'hsr']) {
    const row = rows.find(r => r.game.id === id)!
    assert.equal(row.rank, row.closingRank + 10)
  }
  assert.equal(boardAt(games, list, at + HOUR, new Map())[0].game.id, 'genshin')
})

test('a midnight relaunch replaces the previous lead without showing a drop badge', () => {
  const events = [event(1, at), event(1, midnight + DAY, 'pool')]
  for (const now of [midnight + DAY - 1, midnight + DAY]) {
    const row = boardAt(games, events, now, new Map())[0]
    assert.equal(row.updatedToday, true)
    assert.equal(row.aboutToDrop, false)
  }
})
