import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { byId, games } from '../src/catalog.ts'
import { HOUR } from '../src/time.ts'
import { isSnapshot, type GameEvent, type Snapshot, type Source } from '../src/types.ts'
import { readCalendar } from './calendar.ts'
import { readOfficial } from './announcements.ts'
import { appleUrl, mergeEvents, timelineEvents, timelineUrl, versions } from './sources.ts'

const path = new URL('../public/data.json', import.meta.url)
const now = Date.now()
async function download(url: string) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'error' })
  if (!res.ok) throw Error('HTTP ' + res.status)
  return res
}

async function previous(): Promise<Snapshot> {
  let fallback: Snapshot = { schema: 1, checkedAt: 0, versionsAt: 0, calendarAt: 0, timelineAt: 0, officialAt: 0, events: [] }
  try {
    const local = JSON.parse(await readFile(path, 'utf8'))
    if (!isSnapshot(local)) throw Error('快照无效')
    fallback = local
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err
  }
  const origin = process.env.PAGES_URL
  if (origin && /^https:\/\/[\w.-]+\.github\.io\/[\w.-]+\/?$/.test(origin)) {
    try {
      const remote = await (await download(origin.replace(/\/$/, '') + '/data.json?t=' + now)).json()
      if (isSnapshot(remote) && remote.checkedAt > fallback.checkedAt && remote.checkedAt <= now) return remote
    } catch {
      console.warn('线上快照暂不可用，回退到仓库快照')
    }
  }
  return fallback
}

const base = await previous()
const fresh = new Set<Source>()
const incoming: GameEvent[] = []
const snapshot: Snapshot = { ...base }

async function collect(source: Exclude<Source, 'manual'>, load: () => Promise<GameEvent[]>) {
  try {
    const updates = await load()
    if (!updates.length) throw Error('返回空数据')
    incoming.push(...updates)
    fresh.add(source)
    const count = new Set(updates.map(e => e.id)).size
    console.log(source, '本轮取得记录的游戏数', count)
    if (source === 'apple') {
      if (count === games.length) snapshot.versionsAt = now
      else console.warn('部分游戏暂未查到，保留之前记录')
    } else if (source === 'timeline') snapshot.timelineAt = now
    else if (source === 'official') snapshot.officialAt = now
    else snapshot.calendarAt = now
  } catch (err) {
    console.warn(source + ' 本次更新失败，保留已有记录。', err instanceof Error ? err.message : '')
  }
}

// The individual publisher sites are consulted less often than the two aggregate feeds.
const deep = process.env.GITHUB_EVENT_NAME !== 'schedule' || now - base.calendarAt >= 100 * 60_000
await Promise.all([
  collect('apple', async () => versions((await (await download(appleUrl)).json()).results, now)),
  collect('timeline', async () => timelineEvents(await (await download(timelineUrl)).text(), now)),
  deep && collect('calendar', () => readCalendar(now)),
  (now - base.officialAt >= 5.75 * HOUR || process.env.GITHUB_EVENT_NAME === 'workflow_dispatch')
    && collect('official', () => readOfficial(now)),
])

const manual: GameEvent[] = JSON.parse(await readFile(new URL('overrides.json', import.meta.url), 'utf8'))
for (const e of manual) {
  if (!byId.has(e.id) || e.source !== 'manual' || !e.url?.startsWith('https://') || e.kind !== 'pool')
    throw Error('手动排期必须包含受支持的游戏 ID、卡池时间和来源链接')
}
snapshot.events = mergeEvents(base.events, [...manual, ...incoming], fresh, now)
if (!fresh.size) throw Error('各数据源均未更新，保留线上部署')
snapshot.checkedAt = now
const titles = new Set(snapshot.events.filter(e => e.source === 'apple').map(e => e.id))
if (titles.size < games.length) throw Error('缺少版号 ' + games.filter(g => !titles.has(g.id)).map(g => g.name))
if (!isSnapshot(snapshot)) throw Error('生成的排期未通过结构校验')
if (now - snapshot.versionsAt > 12 * HOUR) console.warn('完整版本快照已超过 12 小时')
console.log('保存', titles.size, '款游戏，含最近或未来卡池的游戏',
  new Set(snapshot.events.filter(e => e.kind === 'pool').map(e => e.id)).size)
await mkdir(new URL('../public/', import.meta.url), { recursive: true })
await writeFile(path, JSON.stringify(snapshot, null, 2) + '\n')
