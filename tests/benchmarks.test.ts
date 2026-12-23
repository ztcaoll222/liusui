import assert from 'node:assert/strict'
import { test } from 'node:test'
import { boardAt, DRAW, overtakeTime, pastDay, quotesAt, searchGames } from '../src/board.ts'
import { douyinEnd, fraction, SINGLE_CHANCE, WUWA_MISS_CHANCE } from '../src/lottery.ts'
import { benchmarkById, benchmarks, boardEntries, byId, douyin, games, kugou } from '../src/catalog.ts'
import { bulletins } from '../src/news.ts'
import { DAY, dayStart, HOUR, MINUTE } from '../src/time.ts'
import type { GameEvent } from '../src/types.ts'

const start = Date.parse('2032-04-04T08:00:00+08:00')
const at = (events: GameEvent[], time: number) => boardAt(boardEntries, events, time, new Map())
const entry = (events: GameEvent[], time: number, id = 'wuwa') => at(events, time).find(r => r.game.id === id)!
const failure = (events: GameEvent[], time: number) => bulletins(at(events, time), time).filter(n => n.text.includes('kg 拉了'))
function event(id: string, when: number, kind: GameEvent['kind'] = 'pool'): GameEvent {
  return { id, kind, title: '开场', at: when, source: kind === 'pool' ? 'calendar' : 'apple' }
}
function combo(id: string, when: number) {
  return [event(id, when, 'version'), event(id, when)]
}

test('five searchable benchmarks occupy default slots, never enter game feeds, and ignore spurious releases', () => {
  const events = benchmarks.flatMap(app => combo(app.id, start))
  const rows = at(events, start)
  assert.deepEqual(rows, at([], start))
  assert.equal(rows.length, games.length + 5)
  assert.deepEqual([1, 4, 9, 11, 12].map(i => rows[i - 1].game.name),
    ['抖音', '腾讯视频', '网易云音乐', '爱奇艺', '酷狗音乐'])
  assert.deepEqual(rows.filter(r => !benchmarkById.has(r.game.id)).slice(0, 4).map(r => r.game.id).sort(),
    ['genshin', 'hsr', 'wuwa', 'zzz'])
  assert.ok(rows.every(r => !r.aboutToDrop && !r.passes.length && !r.blockedBy))
  assert.ok(benchmarks.every(app => !byId.has(app.id)))
  assert.ok(['dy', '腾讯视屏', '网易云', 'aqy', '酷狗'].every((name, i) => searchGames(benchmarks[i], name)))
  assert.ok(bulletins(rows, start).slice(1).every(n => byId.has(n.game.id)))
})

test('each threshold expires at its exact boundary and matching amounts remain ordered', () => {
  const events = [event('hsr', start)]
  for (const [hours, tag, rank] of [[0, '超腾', 2], [2, '超云', 5], [4, '超爱', 10], [6, '超狗', 12]] as const) {
    const now = start + hours * HOUR
    const rows = at(events, now)
    assert.equal(rows[rank - 1].game.id, 'hsr')
    assert.equal(rows[rank - 1].passes[0].app.tag, tag)
    assert.ok(rows.every((r, i) => r.rank === i + 1 && (!i || r.amount < rows[i - 1].amount)))
    assert.ok(rows.every(r => !benchmarkById.has(r.game.id) || (!r.aboutToDrop && !r.updatedToday)))
    assert.equal(rows[rank - 1].aboutToDrop, false)
    if (hours) assert.notEqual(entry(events, now - 1, 'hsr').passes[0].app.tag, tag)
  }
  assert.equal(entry(events, dayStart(start) + DAY, 'hsr').passes.length, 0)
  assert.equal(overtakeTime(start, start + 80 * MINUTE), '1 小时 20 分钟')
  assert.equal(overtakeTime(start, start), '不足 1 分钟')
})

test('a combo starts one new streak if needed, keeps continuous timers and ignores duplicates', () => {
  const id = 'zzz'
  const second = start
  const events = [event(id, second, 'version'), event(id, start - 2 * HOUR),
    event(id, start + HOUR), event(id, start + 3 * HOUR, 'version')]
  const rows = entry(events, second, id)
  assert.equal(rows.passes[0].since, second)
  assert.equal(rows.passes[1].since, start - 2 * HOUR)
  for (const [hours, tag] of [[0, '超抖'], [3, '超腾'], [4, '超云'], [8, '超爱'], [12, '超狗']] as const) {
    const now = second + hours * HOUR
    const row = entry(events, now, id)
    assert.equal(row.passes[0].app.tag, tag)
    assert.deepEqual(row.passes, entry([...events].reverse(), now, id).passes)
  }
  const early = [event('arknights', start), event('arknights', start + HOUR / 2, 'version')]
  assert.equal(entry(early, start + 2 * HOUR, 'arknights').passes[0].since, start)
  const late = [event('arknights', start), event('arknights', start + 13 * HOUR, 'version')]
  assert.equal(entry(late, start + 13 * HOUR, 'arknights').passes[0].since, start + 13 * HOUR)
})

test('a failed Kugou check short-circuits even a winning single draw or a guaranteed double launch', () => {
  const time = start + 6 * DAY
  const day = dayStart(time)
  assert.ok(fraction('wuwa/kugou/' + day) < WUWA_MISS_CHANCE)
  assert.ok(fraction('douyin/' + day + '/wuwa') < SINGLE_CHANCE)
  const events = [event('wuwa', time), event('wuwa', time + HOUR, 'version'), event('wuwa', time + 2 * HOUR)]
  assert.deepEqual(failure(events, time - 1), [])
  for (const now of [time, time + DRAW, time + HOUR, time + 2 * HOUR, day + DAY - 1]) {
    const rows = at(events, now)
    const wuwa = rows.find(r => r.game.id === 'wuwa')!
    const kg = rows.find(r => r.game.id === kugou.id)!
    assert.equal(wuwa.rank, kg.rank + 1)
    assert.ok(wuwa.amount < kg.amount)
    assert.equal(wuwa.blockedBy?.id, kugou.id)
    assert.deepEqual(wuwa.passes, [])
    assert.equal(wuwa.aboutToDrop, false)
    const stories = failure(events, now)
    assert.equal(stories.length, 1)
    assert.equal(stories[0].game.id, 'wuwa')
    assert.match(stories[0].text, /打不过酷狗|连酷狗都打不过/)
    assert.ok(stories[0].at >= time && stories[0].at <= now)
    assert.equal(new Set(bulletins(rows, now).map(n => n.game.id)).size, 16)
    assert.ok(!bulletins(rows.filter(r => r !== kg), now).some(n => n.text.includes('kg 拉了')))
    assert.ok(!bulletins(rows.map(r => r === wuwa ? { ...r, rank: 1 } : r), now).some(n => n.text.includes('kg 拉了')))
  }
  const tomorrow = entry(events, day + DAY)
  assert.equal(tomorrow.rank, tomorrow.closingRank + 10)
  assert.equal(tomorrow.aboutToDrop, false)
  assert.ok(!tomorrow.blockedBy)
  assert.deepEqual(failure(events, day + DAY), [])
})

test('beating Kugou alone or passing Douyin never produces the failure bulletin', () => {
  for (const [time, top] of [[start, '超腾'], [start + DAY, '超抖']] as const) {
    const events = [event('wuwa', time)]
    const row = entry(events, time)
    assert.equal(row.passes[0].app.tag, top)
    assert.equal(row.passes.at(-1)?.app.id, kugou.id)
    assert.deepEqual(failure(events, time), [])
    assert.deepEqual(failure(events, time + 9 * HOUR), [])
    const both = combo('wuwa', time)
    assert.equal(entry(both, time).rank, 1)
    assert.deepEqual(failure(both, time), [])
  }
})

test('same-tier launches share a draw, unaffected by network order, across all five independent price curves', () => {
  const events = ['genshin', 'hsr', 'zzz'].flatMap(id => combo(id, start))
  const orders = new Set<string>()
  for (let i = 0; i < 15; i++) {
    const now = start + i * DRAW
    const rows = quotesAt(boardEntries, events, now)
    const quiet = quotesAt(boardEntries, [], now)
    const reversed = quotesAt([...boardEntries].reverse(), [...events].reverse(), now + DRAW - 1)
    const ids = rows.slice(0, 3).map(r => r.game.id)
    orders.add(ids.join(','))
    assert.deepEqual(ids, reversed.slice(0, 3).map(r => r.game.id))
    assert.equal(rows[3].game.id, douyin.id)
    for (const app of benchmarks) {
      assert.equal(rows[app.baseRank + 2].game.id, app.id)
      assert.equal(rows[app.baseRank + 2].amount, quiet[app.baseRank - 1].amount)
    }
  }
  assert.ok(orders.size > 1)
  const rows = boardAt(boardEntries, events, start, pastDay(boardEntries, events, start))
  assert.ok(rows.every(r => r.history.length === 49 && r.history.at(-1) === r.amount && Number.isFinite(r.percent)))
})

test('the actual closing ranks survive a collision at 11 and 12 and carry through consecutive days', () => {
  const day = dayStart(start)
  const events = [...combo('genshin', day - HOUR), ...combo('hsr', day - HOUR),
    event('zzz', day + 13 * HOUR), event('arknights', start + DAY)]
  const current = at(events, day + 12 * HOUR)
  assert.deepEqual(current.slice(10, 12).map(r => r.game.id).sort(), ['genshin', 'hsr'])
  assert.deepEqual(current.filter(r => r.aboutToDrop).map(r => [r.closingRank, r.rank]), [[1, 11]])
  assert.equal(current[11].droppedToday, true)
  assert.equal(current[12].game.name, '爱奇艺')
  assert.equal(current[13].game.name, '酷狗音乐')
  assert.equal(at(events, day + 13 * HOUR)[13].game.name, '爱奇艺')
  assert.equal(at(events, day + 13 * HOUR)[14].game.name, '酷狗音乐')
  for (let i = 0; i < 3; i++) {
    const midnight = day + i * DAY
    const yesterday = quotesAt(boardEntries, events, midnight - 1)
    const after = at(events, midnight + 12 * HOUR)
    for (const old of yesterday.filter(r => r.updatedToday)) {
      const next = after.find(r => r.game.id === old.game.id)!
      assert.equal(next.closingRank, old.rank)
      assert.equal(next.rank, old.rank + 10)
    }
  }
})

test('only a successful renewal continues past 3, 6 and 12 hours and every streak stops by 24', () => {
  for (const [offset, totalHours] of [[4, 3], [0, 6], [2, 12], [1, 24]] as const) {
    const since = start + offset * DAY
    const events = combo('hsr', since)
    for (const hours of [3, 6, 12, 24]) {
      const checkpoint = since + hours * HOUR
      const before = entry(events, checkpoint - 1, 'hsr')
      const after = entry(events, checkpoint, 'hsr')
      assert.equal(before.passes[0]?.app === douyin, hours <= totalHours)
      assert.equal(after.passes[0]?.app === douyin, hours < totalHours)
      if (hours <= totalHours) assert.equal(before.passes[0].until, checkpoint)
      if (hours < totalHours) {
        assert.equal(after.passes.length, 5)
        assert.ok(after.passes.every(pass => pass.since === since))
        assert.equal(after.passes[0].until, since + hours * 2 * HOUR)
      }
    }
    assert.equal(douyinEnd('hsr', since, since + 2 * DAY), since + totalHours * HOUR)
  }
})

test('a single launch can pass for three hours and stay above every lower app while extended', () => {
  const events = [event('arknights', start)]
  for (const hours of [0, 2, 3, 6, 11]) {
    const row = entry(events, start + hours * HOUR, 'arknights')
    assert.equal(row.rank, 1)
    assert.equal(row.passes.length, 5)
    assert.ok(row.passes.every(p => p.since === start))
  }
  assert.equal(entry(events, start + 12 * HOUR, 'arknights').passes[0].app, kugou)
})

test('a 24-hour streak survives midnight then falls exactly ten from close, unless relaunched', () => {
  const since = start + DAY
  const events = combo('hsr', since)
  const midnight = dayStart(since) + DAY
  const end = since + DAY
  for (const now of [midnight, end - 1]) {
    const row = entry(events, now, 'hsr')
    assert.equal(row.rank, 1)
    assert.equal(row.closingRank, 1)
    assert.equal(row.passes[0].until, end)
    assert.ok(row.updatedYesterday && !row.updatedToday && !row.aboutToDrop)
    assert.equal(row.passes.length, 5)
    assert.ok(!bulletins(at(events, now), now).some(n => n.game.id === 'hsr' && n.text.includes('飞榜')))
  }
  const after = entry(events, end, 'hsr')
  assert.equal(after.rank, 11)
  assert.ok(after.aboutToDrop && !after.passes.length)
  assert.equal(at(events, end)[0].game, douyin)
  const again = entry([...events, ...combo('hsr', end - HOUR)], end, 'hsr')
  assert.ok(again.updatedToday && again.updatedYesterday)
  assert.equal(again.aboutToDrop, false)
  assert.equal(again.rank, 1)
  assert.equal(again.passes[0].since, end - HOUR)
})

test('the former leader loses the badge on relaunch or at the following Beijing midnight', () => {
  const since = start + DAY
  const events = combo('hsr', since)
  const end = since + DAY
  const nextMidnight = dayStart(end) + DAY
  assert.ok(entry(events, nextMidnight - 1, 'hsr').aboutToDrop)
  assert.ok(!entry(events, nextMidnight, 'hsr').aboutToDrop)
  for (const kind of ['version', 'pool'] as const) {
    const relaunch = [...events, event('hsr', end + HOUR, kind)]
    assert.ok(entry(relaunch, end + HOUR - 1, 'hsr').aboutToDrop)
    assert.ok(!entry(relaunch, end + HOUR, 'hsr').aboutToDrop)
  }
})
