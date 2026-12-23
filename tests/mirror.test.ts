import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { latest, validated, overdue } from '../deploy/replica.ts'
import { HOUR } from '../src/time.ts'
import { boardEntries } from '../src/catalog.ts'

test('the deployed image policy permits the icon of every ranked app and game', () => {
  const icons = JSON.parse(readFileSync(new URL('../src/icons.json', import.meta.url), 'utf8'))
  const config = readFileSync(new URL('../deploy/Caddyfile', import.meta.url), 'utf8')
  const allowed = config.match(/img-src ([^;]+)/)?.[1].split(/\s+/) ?? []
  for (const app of boardEntries) {
    const url = new URL(icons[app.id])
    assert.equal(url.protocol, 'https:')
    assert.ok(allowed.includes(url.origin), app.id + ' icon is blocked')
  }
})

const initial = JSON.parse(readFileSync(new URL('../public/data.json', import.meta.url), 'utf8'))
const data = validated(initial, initial.checkedAt)
test('mirror requires every game, rejects future checks and never replaces a fresher snapshot', () => {
  assert.throws(() => validated({ ...initial, events: [] }, data.checkedAt))
  assert.throws(() => validated({ ...initial, events: data.events.filter(e => e.id !== 'genshin') }, data.checkedAt))
  assert.throws(() => validated(data, data.checkedAt - HOUR))
  const newer = { ...data, checkedAt: data.checkedAt + HOUR }
  assert.equal(latest(data, newer), newer)
  assert.equal(latest(newer, data), newer)
  const stale = { ...newer, events: newer.events.map(e => e.source === 'apple' ? { ...e, at: e.at - HOUR } : e) }
  assert.equal(latest(data, stale), data)
})

test('mirror contacts fallback sources only when the aggregate is overdue', () => {
  const ready = { ...data, versionsAt: data.checkedAt, timelineAt: data.checkedAt,
    calendarAt: data.checkedAt, officialAt: data.checkedAt }
  assert.deepEqual(overdue(ready, ready.checkedAt), [])
  assert.deepEqual(overdue(ready, ready.checkedAt + HOUR + 1), ['apple', 'timeline'])
  assert.deepEqual(overdue(ready, ready.checkedAt + 3 * HOUR), ['apple', 'timeline', 'calendar'])
  assert.deepEqual(overdue(ready, ready.checkedAt + 7 * HOUR), ['apple', 'timeline', 'calendar', 'official'])
  assert.deepEqual(overdue({ ...ready, officialAt: ready.checkedAt - 7 * HOUR }, ready.checkedAt), ['official'])
})

test('an older result from one regional server does not displace a newer release or block other titles', async () => {
  const { preferRecent } = await import('../scripts/refresh.ts')
  const first = data.events.find(e => e.source === 'apple')!
  const second = data.events.find(e => e.source === 'apple' && e.id !== first.id)!
  const later = { ...second, at: second.at + HOUR }
  assert.deepEqual(preferRecent([{ ...first, at: first.at - HOUR }, later], data.events), [later])
})
