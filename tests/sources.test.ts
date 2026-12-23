import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { games, byId } from '../src/catalog.ts'
import { DAY } from '../src/time.ts'
import { isSnapshot, type GameEvent } from '../src/types.ts'
import { calendarPools, mergeEvents, timelineEvents, versions } from '../scripts/sources.ts'
import { announcements, postEvents } from '../scripts/announcements.ts'

const at = Date.parse('2026-12-23T09:00:00+08:00')
const sample: GameEvent = { id: 'hsr', title: '限时跃迁', at, kind: 'pool', source: 'calendar' }

test('Apple dates are selected by numeric app ID rather than result position or listing subtitle', () => {
  const make = (i: number, date: number) => ({
    trackId: games[i].appId, version: '4.8.0', currentVersionReleaseDate: new Date(date).toISOString(),
    releaseDate: new Date(date - DAY).toISOString(),
  })
  const results = [make(3, at + 500), make(2, at - 1000), make(1, at), { ...make(0, at), version: 'not available' }]
  const events = versions(results, at)
  assert.deepEqual(events.map(x => x.id), [games[1].id, games[2].id])
  assert.equal(events[0].at, at)
})

test('calendar ignores wrong regions, null times, expired entries, unknown games, bundles and failures', () => {
  const raw = { title: '角色招募', startTs: at, endTs: at + DAY, tz: 'Asia/Shanghai' }
  const events = calendarPools({
    hsr: { gacha: [raw, { ...raw, title: '招募券礼包' }, { ...raw, startTs: null }, { ...raw, endTs: at - 1 },
      { ...raw, startTs: at - 100 * DAY }, { ...raw, tz: 'Asia/Tokyo' }] },
    genshin: { gachaStale: true, gacha: [raw] }, 'ba-jp': { gacha: [raw] },
    wuwa: { gachaFail: { kind: 'down', reason: 'failed' }, gacha: [raw] },
  }, at)
  assert.equal(events.length, 1)
  assert.equal(events[0].id, 'hsr')
})

test('only mainland banners with a dated period and a safe link become scheduled events', () => {
  const launch = { typeId: 'banner', name: '复刻', start: at, end: at + DAY,
    sources: ['javascript:alert(0)', 'https://sr.mihoyo.com/news/1'], timeCertainty: { start: 'confirmed' } }
  const group = { game: { id: 'honkai-star-rail' }, region: { id: 'cn' }, events: [
    launch, { ...launch, typeId: 'event' }, { ...launch, timeCertainty: { start: 'estimated' } },
    { ...launch, periods: [{ start: at + DAY, end: at + DAY * 2 }], sources: ['https://sr.mihoyo.com.example.org/test'] },
  ] }
  const html = '<script id="timeline-data" type="application/json">' + JSON.stringify({
    groups: [group, { ...group, region: { id: 'jp' } }, { ...group, game: { id: 'untracked' } }],
  }) + '</script>'
  const pools = timelineEvents(html, at)
  assert.equal(pools.length, 2)
  assert.equal(pools[0].url, 'https://sr.mihoyo.com/news/1')
  assert.equal(pools[1].at, at + DAY)
  assert.equal(pools[1].url, 'https://www.gameg.site/')
  assert.throws(() => timelineEvents('maintenance', at))
})

test('a missing feed preserves previous events and a corrected future date can replace a stale one', () => {
  const before = { ...sample, at: at - 2 * DAY }
  const after = { ...sample, at: at + 3 * DAY }
  const scheduled = { ...sample, at: at + 4 * DAY }
  assert.deepEqual(mergeEvents([before, after], [], new Set(), at), [after, before])
  assert.deepEqual(mergeEvents([before, after], [scheduled], new Set(['calendar']), at), [scheduled, before])
  const precise = { ...sample, source: 'timeline' as const }
  assert.deepEqual(mergeEvents([], [sample, precise, sample], new Set(), at), [precise])
  const amended = { ...sample, source: 'manual' as const }
  assert.deepEqual(mergeEvents([], [sample, precise, amended], new Set(), at), [amended])
})

test('a dated official recruitment is detected even if no iOS update was released', () => {
  const html = '<title>测试 官方公告</title><span class="tap-time moment-card__time" title="2026/12/21 01:00"></span>'
    + '<a class="tap-router moment-article__link" href="/moment/123?group_id=789"><span itemprop="name">限时招募预告</span>'
    + '特殊招募开放时间：2026年12月23日4:00～2027年1月13日3:59</a>'
  const list = announcements(html, at)
  const events = postEvents('nikke', list, at)
  assert.equal(events.length, 1)
  assert.equal(events[0].at, Date.parse('2026-12-23T04:00:00+08:00'))
  assert.equal(events[0].url, 'https://www.taptap.cn/moment/123')
  assert.equal(announcements(html.replace('官方公告', '讨论'), at).length, 0)
  assert.equal(postEvents('nikke', [{ ...list[0], title: '限时招募礼包' }], at).length, 0)
  assert.equal(postEvents('nikke', [{ ...list[0], body: '限时招募还剩一天' }], at).length, 0)
})

test('announcements across new year resolve to the right year and maintenance is marked as approximate', () => {
  const first = { title: '限定卡池', date: at, body: '活动时间：1月2日更新后~1月8日', url: 'https://www.taptap.cn/moment/3' }
  const events = postEvents('producer', [first, { ...first, title: '签到', body: '活动时间：1月1日12:00' }], at)
  assert.equal(events.length, 1)
  assert.equal(events[0].approximate, true)
  assert.equal(events[0].at, Date.parse('2027-01-02T12:00:00+08:00'))
})

test('the checked-in or refreshed snapshot contains each tracked game, valid dates and no repeated triggers', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'))
  assert.ok(isSnapshot(data))
  assert.equal(new Set(games.map(g => g.appId)).size, games.length)
  assert.equal(byId.size, games.length)
  assert.equal(new Set(data.events.filter(e => e.source === 'apple').map(e => e.id)).size, games.length)
  assert.equal(new Set(data.events.map(e => e.id + e.kind + e.at)).size, data.events.length)
  assert.ok(data.events.every(e => byId.has(e.id)))
  assert.ok(!isSnapshot({ ...data, events: [{ ...sample, url: 'javascript:noop()' }] }))
})

test('partial outages never erase a future opening for a different game on the same feed', () => {
  const saved = { ...sample, at: at + DAY }
  const other = { ...sample, id: 'zzz' }
  const rows = mergeEvents([saved], [other], new Set(['calendar']), at)
  assert.deepEqual(rows, [saved, other])
})

test('a specific source URL survives when the game calendar supplies the better time', () => {
  const earlier = { ...sample, at: at - 1, source: 'timeline' as const,
    url: 'https://sr.mihoyo.com/news/1', approximate: true }
  const rows = mergeEvents([], [earlier, sample], new Set(['timeline', 'calendar']), at)
  assert.deepEqual(rows, [{ ...sample, url: earlier.url }])
})

test('confirmed version-only launches are honored and never displace actual Apple versions on the same day', () => {
  const version = { typeId: 'version', name: '春季版本', start: at, end: at + DAY * 25,
    sources: ['https://ys.mihoyo.com/main/news/detail/1'], timeCertainty: { start: 'confirmed' } }
  const html = '<script id="timeline-data">' + JSON.stringify({
    groups: [{ game: { id: 'genshin-impact' }, region: { id: 'cn' },
      events: [{ ...version, typeId: 'banner', start: at - DAY }],
      versions: [version, { ...version, start: at + DAY, timeCertainty: { start: 'estimated' } }] }],
  }) + '</script>'
  const parsed = timelineEvents(html, at)
  assert.equal(parsed.filter(r => r.kind === 'version').length, 1)
  const apple: GameEvent = { ...sample, id: 'genshin', kind: 'version', source: 'apple', at: at - 1 }
  const merged = mergeEvents([apple], parsed, new Set(['timeline']), at)
  assert.deepEqual(merged.filter(r => r.kind === 'version'), [apple])
})

test('a pre-announced pool uses maintenance end and corrects a prior mistaken publication timestamp', async () => {
  const { stellaPools } = await import('../scripts/stella.ts')
  const prior: GameEvent = { ...sample, title: '「星光」：测试', id: 'stellasora', at: at - 2 * DAY }
  const events = stellaPools([
    { id: 12, title: '12月22日维护更新说明', description: '维护时间 2026年12月22日 11:00 ~ 17:00' },
    { id: 13, title: '「星光」限时招募开启', description: '招募时间 2026/12/22 维护结束后 ~ 2027/01/05 10:59' },
    { id: 14, title: '招募纪念活动', description: '活动时间 2026/12/21 19:00 ~ 2027/01/05 10:59' },
    { id: 15, title: '「星星」限时招募开启', description: '招募时间 2026/12/31 维护结束后 ~ 2027/01/18 10:59' },
  ], at)
  assert.equal(events.length, 1)
  assert.equal(events[0].at, Date.parse('2026-12-22T17:00:00+08:00'))
  assert.equal(events[0].approximate, true)
  assert.deepEqual(mergeEvents([prior], events, new Set(['calendar']), at), events)
})
