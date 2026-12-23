import { test } from 'node:test'
import assert from 'node:assert/strict'
import { boardEntries, games, byId } from '../src/catalog.ts'
import { boardAt } from '../src/board.ts'
import { bulletins } from '../src/news.ts'
import { club, debate } from '../src/dispatches.ts'
import { DAY, HOUR } from '../src/time.ts'
import type { GameEvent } from '../src/types.ts'

const now = Date.parse('2030-01-21T15:00:00+08:00')
const yesterday = ['wuwa', 'zzz', 'genshin', 'bh2', 'hlr', 'czn'].map((id, i): GameEvent => ({
  id, kind: i % 2 ? 'pool' : 'version', source: i % 2 ? 'calendar' : 'apple',
  at: now - DAY, title: '更新',
}))

test('dispatches use the right games, actual closing ranks and distinct copy across all four batches', () => {
  assert.ok(Object.keys(club).every(id => byId.has(id)))
  for (let i = 0; i < 15; i++) {
    const time = now + i * HOUR / 12
    const rows = boardAt(games, yesterday, time, new Map())
    const news = bulletins(rows, time)
    assert.equal(news.length, 16)
    assert.equal(new Set(news.map(n => n.game.id)).size, 16)
    assert.equal(new Set(news.map(n => n.text)).size, 16)
    assert.ok(news.every((n, i) => n.at <= now + 2 * HOUR && (!i || n.at < news[i - 1].at)))
    const drop = rows.find(r => r.game.id === news[1].game.id)!
    assert.equal(drop.rank - drop.closingRank, 10)
    assert.ok(news[1].text.includes('昨收第 ' + drop.closingRank + '，今报第 ' + drop.rank))
    assert.ok(club[news[2].game.id].includes(news[2].text))
    assert.ok(debate.includes(news[3].text))
    const all = Object.values(club).flat()
    assert.ok(news.every(n => !all.includes(n.text) || club[n.game.id]?.includes(n.text)))
  }
})

test('empty days have duty news without invented releases or falls', () => {
  const news = bulletins(boardAt(games, [], now, new Map()), now)
  assert.ok(news[1].text.includes('轮流值班'))
  assert.ok(!news.some(n => n.text.includes('较昨收回落')))
  assert.deepEqual(bulletins([], now), [])
})

test('the three featured games get more themed stories without fixed slots or back-to-back repeats', () => {
  const ids = ['genshin', 'hsr', 'wuwa']
  const rows = boardAt(boardEntries, [], now, new Map())
  // Keep all three eligible for the first themed slot, outside the duty and banter picks.
  const feed = [...rows.filter(r => !ids.includes(r.game.id)), ...rows.filter(r => ids.includes(r.game.id))]
  const counts = new Map<string, number>()
  const rounds = 2016
  let previous = new Set<string>()
  for (let i = 0; i < rounds; i++) {
    const time = now + i * 300_000
    const stories = bulletins(feed, time)
    const first = stories[2]
    assert.ok(club[first.game.id].includes(first.text))
    counts.set(first.game.id, (counts.get(first.game.id) ?? 0) + 1)
    const current = new Set(stories.filter(s => ids.includes(s.game.id) && club[s.game.id].includes(s.text))
      .map(s => s.text))
    assert.ok([...current].every(line => !previous.has(line)))
    previous = current
    if (i % 100 === 0)
      assert.deepEqual(bulletins(feed, time + 3000).map(s => s.text), stories.map(s => s.text))
  }
  const total = ids.reduce((sum, id) => sum + (counts.get(id) ?? 0), 0)
  assert.ok(total > rounds * 0.32 && total < rounds * 0.46)
  assert.ok(ids.every(id => counts.get(id)! > rounds * 0.09))
  assert.ok(counts.size >= 20)
})

test('the steel basin compares retained value, and both featured jokes stay in the ordinary rotation', () => {
  const basin = club.hsr.filter(line => line.includes('不锈钢盆'))
  assert.ok(basin.length >= 2)
  assert.ok(basin.every(line => /六命/.test(line) && /保值/.test(line) && !/辅助|零轮|打怪/.test(line)))
  assert.ok(club.hsr.every(line => !line.includes('脸盆')))
  const rows = boardAt(boardEntries, [{ ...yesterday[0], id: 'bh3', at: now }], now, new Map())
  const wanted = new Map([['三年，三颗粉球。财务确认，年化一抽。', 'genshin'], ...basin.map(line => [line, 'hsr'] as const)])
  const seen = new Set<string>()
  let absent = false
  for (let step = 0; step < 3000; step++) {
    const feed = bulletins(rows, now + step * 300_000)
    const hits = feed.filter(item => wanted.has(item.text))
    if (!hits.length) absent = true
    for (const item of hits) {
      assert.equal(item.game.id, wanted.get(item.text))
      seen.add(item.text)
    }
    if (seen.size === wanted.size && absent) break
  }
  assert.ok(absent)
  assert.equal(seen.size, wanted.size)
})

test('community additions rotate in the normal pool without guaranteed positions or batches', () => {
  const references = ['跳过剧情就是跳过人生', '龙脉', '恶魔公司']
  const ids = ['genshin', 'hsr']
  const rows = boardAt(games, [], now, new Map())
  const available = ids.map(id => rows.find(row => row.game.id === id)!)
  const ordinary = rows.filter(row => !ids.includes(row.game.id))
  const feed = [...ordinary, ...available]
  const positions = new Set<number>()
  const seen = new Set<string>()
  let plain = false
  for (let step = 0; step < 1000; step++) {
    const news = bulletins(feed, now + step * 5 * 60_000)
    const hits = news.filter(item => ids.includes(item.game.id)
      && references.some(term => item.text.includes(term)))
    if (!hits.length) plain = true
    for (const item of hits) {
      positions.add(Math.floor(news.indexOf(item) / 4))
      for (const term of references) if (item.text.includes(term)) seen.add(item.game.id + term)
    }
  }
  assert.equal(seen.size, ids.length * references.length)
  assert.ok(plain && positions.size >= 2)
})

test('Wuthering Waves lines are distinct, correctly attributed and can appear throughout the feed', () => {
  const game = 'wuwa'
  const lines = club[game]
  assert.equal(new Set(lines).size, lines.length)
  assert.ok(lines.some(line => line.includes('雪豹')))
  assert.ok(lines.some(line => line.includes('后方')))
  const rows = boardAt(games, [], now, new Map())
  const used = new Set<string>()
  const batches = new Set<number>()
  for (let step = 0; step < 4032; step++) {
    const news = bulletins(rows, now + step * 300_000)
    news.forEach(({ game: title, text }, index) => {
      if (!lines.includes(text)) return
      assert.equal(title.id, game)
      used.add(text)
      batches.add(Math.floor(index / 4))
    })
    if (used.size === lines.length && batches.size === 4) break
  }
  assert.equal(batches.size, 4)
  assert.equal(used.size, lines.length)
})
