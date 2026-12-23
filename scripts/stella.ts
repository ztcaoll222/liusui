import { DAY, HOUR, MINUTE } from '../src/time.ts'
import type { GameEvent } from '../src/types.ts'

export const stellaNews = 'https://stellasora.yostar.cn/api/resource/news?index=1&size=20&type=notice'

interface Notice {
  id: number
  title: string
  description: string
}

function timestamp(date: string, h: string, m: string) {
  const [year, month, day] = date.split(/[年/月日.-]/).map(Number)
  return Date.UTC(year, month - 1, day) + (+h - 8) * HOUR + +m * MINUTE
}

// Stella Sora publishes notices in advance. A gacha that opens after maintenance
// is anchored to the announced maintenance end, never to the publication date.
export function stellaPools(rows: Notice[], now: number): GameEvent[] {
  const maintenance = new Map<number, number>()
  for (const { description, title } of rows) {
    if (!title.includes('维护')) continue
    const end = description.match(/维护时间\s*(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})日?\s*\d{1,2}:\d{2}\s*[~～\-—]\s*(?:(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})日?\s*)?(\d{1,2}):(\d{2})/)
    if (end) maintenance.set(timestamp(end[1], '0', '0'), timestamp(end[2] || end[1], end[3], end[4]))
  }
  const events: GameEvent[] = []
  for (const { description, title, id } of rows) {
    if (!title.includes('招募') || !Number.isSafeInteger(id)) continue
    const start = description.match(/招募时间\s*(20\d\d[年/.-]\d{1,2}[月/.-]\d{1,2})日?\s*(?:(\d{1,2}):(\d{2})|(?:维护|更新)(?:结束|完成)?后)/)
    if (!start) continue
    const at = start[2] ? timestamp(start[1], start[2], start[3]) : maintenance.get(timestamp(start[1], '0', '0'))
    if (!at || at < now - 75 * DAY || at > now + 45 * DAY) continue
    events.push({
      id: 'stellasora', kind: 'pool', source: 'calendar',
      title: title.trim().slice(0, 90), at, url: 'https://stellasora.yostar.cn/news/' + id,
      ...(!start[2] ? { approximate: true } : {}),
    })
  }
  return events
}
