import { games } from '../src/catalog.ts'
import { isSnapshot, type GameEvent, type Snapshot, type Source } from '../src/types.ts'
import { appleUrl, mergeEvents, timelineEvents, timelineUrl, versions } from './sources.ts'

export type Feed = Exclude<Source, 'manual'>

export async function download(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'error' })
  if (!response.ok) throw Error('HTTP ' + response.status)
  const body = await response.text()
  if (body.length > 5_000_000) throw Error('数据超过安全上限')
  return body
}

// Slow announcement sources are loaded only for a scheduled deep refresh.
const readers: Record<Feed, (now: number) => Promise<GameEvent[]>> = {
  apple: async now => versions(JSON.parse(await download(appleUrl)).results, now),
  timeline: async now => timelineEvents(await download(timelineUrl), now),
  calendar: async now => (await import('./calendar.ts')).readCalendar(now),
  official: async now => (await import('./announcements.ts')).readOfficial(now),
}

export function preferRecent(updates: GameEvent[], previous: GameEvent[]) {
  const current = new Map<string, number>()
  for (const e of previous) {
    if (e.source === 'apple') current.set(e.id, Math.max(e.at, current.get(e.id) ?? 0))
  }
  return updates.filter(e => e.source !== 'apple' || e.at >= (current.get(e.id) ?? 0))
}

export async function refresh(base: Snapshot, now: number, feeds: Feed[], manual: GameEvent[]) {
  const snapshot = { ...base }
  const refreshed = new Set<Source>()
  const results = await Promise.all(feeds.map(async source => {
    try {
      const updates = preferRecent(await readers[source](now), base.events)
      if (!updates.length) throw Error('返回空数据')
      refreshed.add(source)
      const count = new Set(updates.map(e => e.id)).size
      console.log(source, '本轮取得记录的游戏数', count)
      if (source === 'apple') {
        if (count === games.length) snapshot.versionsAt = now
        else console.warn('部分游戏暂未查到最新版本，保留之前记录')
      } else if (source === 'timeline') snapshot.timelineAt = now
      else if (source === 'official') snapshot.officialAt = now
      else snapshot.calendarAt = now
      return updates
    } catch (err) {
      console.warn(source + ' 本次更新失败，保留已有记录。', err instanceof Error ? err.message : '')
      return []
    }
  }))
  if (!refreshed.size) throw Error('各数据源均未更新，保留线上部署')
  snapshot.events = mergeEvents(base.events, [...manual, ...results.flat()], refreshed, now)
  snapshot.checkedAt = now
  const titles = new Set(snapshot.events.filter(e => e.source === 'apple').map(e => e.id))
  if (games.some(g => !titles.has(g.id))) throw Error('缺少版号 ' + games.filter(g => !titles.has(g.id)).map(g => g.name))
  if (!isSnapshot(snapshot)) throw Error('生成的排期未通过结构校验')
  return snapshot
}
