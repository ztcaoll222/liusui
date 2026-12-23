import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { byId, games } from '../src/catalog.ts'
import { HOUR, MINUTE } from '../src/time.ts'
import { isSnapshot, type GameEvent, type Snapshot } from '../src/types.ts'
import { download, refresh, type Feed } from './refresh.ts'

const path = new URL('../public/data.json', import.meta.url)
const now = Date.now()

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
      const remote = JSON.parse(await download(origin.replace(/\/$/, '') + '/data.json?t=' + now))
      if (isSnapshot(remote) && remote.checkedAt > fallback.checkedAt && remote.checkedAt <= now) return remote
    } catch {
      console.warn('线上快照暂不可用，回退到仓库快照')
    }
  }
  return fallback
}

const base = await previous()
const feeds: Feed[] = ['apple', 'timeline']
if (process.env.GITHUB_EVENT_NAME !== 'schedule' || now - base.calendarAt >= 100 * MINUTE)
  feeds.push('calendar')
if (now - base.officialAt >= 5.75 * HOUR || process.env.GITHUB_EVENT_NAME === 'workflow_dispatch')
  feeds.push('official')

const manual: GameEvent[] = JSON.parse(await readFile(new URL('overrides.json', import.meta.url), 'utf8'))
for (const e of manual) {
  if (!byId.has(e.id) || e.source !== 'manual' || !e.url?.startsWith('https://') || e.kind !== 'pool')
    throw Error('手动排期必须包含受支持的游戏 ID、卡池时间和来源链接')
}

const snapshot = await refresh(base, now, feeds, manual)
if (now - snapshot.versionsAt > 12 * HOUR) console.warn('完整版本快照已超过 12 小时')
console.log('保存', games.length, '款游戏，含最近或未来卡池的游戏',
  new Set(snapshot.events.filter(e => e.kind === 'pool').map(e => e.id)).size)
await mkdir(new URL('../public/', import.meta.url), { recursive: true })
await writeFile(path, JSON.stringify(snapshot, null, 2) + '\n')
