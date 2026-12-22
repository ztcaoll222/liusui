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
  assert.ok(quotesAt(active, events, at - 1).every(r => !r.pinned))
  const rows = quotesAt(active, events, at)
  assert.equal(rows[0].game.id, active[5].id)
  assert.equal(rows[0].pinned, true)
  assert.equal(rows.filter(r => r.pinned).length, 1)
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
  assert.equal(lead.pinned, true)
  assert.equal(quotesAt(active, events, midnight + DAY - 1)[0].pinned, true)
  assert.equal(quotesAt(active, events, midnight + DAY)[0].pinned, false)
})

test('coincident releases, duplicate pools and a dual trigger yield one contiguous leading group', () => {
  const events = [event(1, midnight), event(3, midnight + 1, 'pool'), event(3, at, 'pool'),
    event(1, at - 2, 'pool'), event(4), event(4), event(2, at + HOUR)]
  const expected = [1, 3, 4].map(i => active[i].id).sort()
  const rows = quotesAt(active, events, at)
  assert.equal(rows.length, active.length)
  assert.deepEqual(rows.slice(0, 3).map(r => r.game.id).sort(), expected)
  assert.equal(rows.filter(r => r.pinned).length, 3)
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
  assert.equal(quotes.filter(r => r.pinned).length, Math.floor(games.length / 2))
})

test('ordinary games are sorted by simulated amount and cannot overtake pinned rows', () => {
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
