export type Source = 'apple' | 'calendar' | 'timeline' | 'official' | 'manual'
export type EventKind = 'version' | 'pool'

export interface GameEvent {
  id: string
  kind: EventKind
  at: number
  title: string
  source: Source
  url?: string
  approximate?: boolean
}

export interface Snapshot {
  schema: 1
  checkedAt: number
  versionsAt: number
  calendarAt: number
  timelineAt: number
  officialAt: number
  events: GameEvent[]
}

export function isSnapshot(data: unknown): data is Snapshot {
  if (!data || typeof data !== 'object') return false
  const s = data as Partial<Snapshot>
  return s.schema === 1 && Number.isSafeInteger(s.checkedAt)
    && Number.isSafeInteger(s.versionsAt) && Number.isSafeInteger(s.calendarAt)
    && Number.isSafeInteger(s.timelineAt) && Number.isSafeInteger(s.officialAt)
    && Array.isArray(s.events) && s.events.length > 0
    && s.events.every(e => e && typeof e.id === 'string' && typeof e.title === 'string'
      && e.title.length > 0 && e.title.length <= 120 && ['version', 'pool'].includes(e.kind)
      && Number.isSafeInteger(e.at) && e.at > 0 && e.at < 4_102_444_800_000
      && ['apple', 'timeline', 'calendar', 'official', 'manual'].includes(e.source)
      && (e.url === undefined || (typeof e.url === 'string' && /^https:\/\/[^\s]+$/.test(e.url))))
}
