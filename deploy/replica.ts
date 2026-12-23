import type { Feed } from '../scripts/refresh.ts'
import { games } from '../src/catalog.ts'
import { HOUR } from '../src/time.ts'
import { isSnapshot, type Snapshot } from '../src/types.ts'

// The mirror consumes public data only. Never execute remote content or load deployment credentials.
export function validated(input: unknown, now: number): Snapshot {
  if (!isSnapshot(input) || input.checkedAt > now + 60_000 || input.events.length > 10_000)
    throw Error('Invalid snapshot shape or clock')
  const versions = new Set(input.events.filter(e => e.kind === 'version' && e.source === 'apple').map(e => e.id))
  if (!games.every(g => versions.has(g.id))) throw Error('Incomplete catalog')
  return input
}

export function latest(old: Snapshot, incoming: Snapshot): Snapshot {
  if (incoming.checkedAt <= old.checkedAt) return old
  const high = new Map<string, number>()
  for (const e of incoming.events) {
    if (e.source === 'apple') high.set(e.id, Math.max(e.at, high.get(e.id) ?? 0))
  }
  // Some storefront mirrors temporarily report an older build with a more recent fetch time.
  for (const e of old.events) {
    if (e.source === 'apple' && e.at > (high.get(e.id) ?? 0)) return old
  }
  return incoming
}

export function overdue(data: Snapshot, now: number): Feed[] {
  const feeds: Feed[] = []
  if (now - data.versionsAt > HOUR) feeds.push('apple')
  if (now - data.timelineAt > HOUR) feeds.push('timeline')
  if (now - data.calendarAt > 2.5 * HOUR) feeds.push('calendar')
  if (now - data.officialAt > 6.5 * HOUR) feeds.push('official')
  return feeds
}
