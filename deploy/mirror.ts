import { readFile, rename, writeFile } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'
import { download, refresh } from '../scripts/refresh.ts'
import { MINUTE } from '../src/time.ts'
import type { Snapshot } from '../src/types.ts'
import { latest, overdue, validated } from './replica.ts'

const url = 'https://ztcaoll222.github.io/liusui/data.json'
const file = '/state/data.json'
let lastFallback = 0
let data = validated(JSON.parse(await readFile('/app/initial.json', 'utf8')), Date.now())

async function publish(next: Snapshot) {
  await writeFile(file + '.part', JSON.stringify(next) + '\n', { mode: 0o644 })
  await rename(file + '.part', file)
  data = next
  console.log('Snapshot published', new Date(data.checkedAt).toISOString(), data.events.length, 'events')
}

try {
  const saved = validated(JSON.parse(await readFile(file, 'utf8')), Date.now())
  data = latest(data, saved)
} catch {
  console.log('Initializing mirror from local release')
}
await publish(data)
await writeFile('/state/heartbeat', String(Date.now()))

for (;;) {
  const now = Date.now()
  try {
    const response = await download(url + '?v=' + Math.floor(now / (5 * MINUTE)))
    const updated = latest(data, validated(JSON.parse(response), now))
    if (updated !== data) await publish(updated)
  } catch (e) {
    console.warn('Pages unavailable, serving last good snapshot.', e instanceof Error ? e.message : '')
  }
  const feeds = overdue(data, now)
  if (feeds.length && now - lastFallback >= 25 * MINUTE) {
    lastFallback = now
    try {
      const overrides = data.events.filter(e => e.source === 'manual')
      const next = await refresh(data, now, feeds, overrides)
      await publish(validated(next, Date.now()))
    } catch (e) {
      console.warn('Fallback unavailable, keeping last good snapshot.', e instanceof Error ? e.message : '')
    }
  }
  await writeFile('/state/heartbeat', String(Date.now()))
  await delay(5 * MINUTE)
}
