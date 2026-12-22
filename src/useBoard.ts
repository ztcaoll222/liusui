import { computed, onMounted, onUnmounted, shallowRef } from 'vue'
import { boardAt, pastDay, TICK, tickAt } from './board'
import { games } from './catalog'
import { isSnapshot, type Snapshot } from './types'
import { MINUTE } from './time'
declare const __SNAPSHOT__: Snapshot

const fallback = __SNAPSHOT__
if (!isSnapshot(fallback)) throw Error('初始快照无效')

export function useBoard() {
  const snapshot = shallowRef<Snapshot>(fallback)
  const now = shallowRef(tickAt(Date.now()))
  const paused = shallowRef(false)
  const offline = shallowRef(false)
  const events = computed(() => snapshot.value.events)
  const windowStart = computed(() => Math.floor(now.value / MINUTE) * MINUTE)
  const history = computed(() => pastDay(games, events.value, windowStart.value))
  const rows = computed(() => boardAt(games, events.value, now.value, history.value))
  const pinned = computed(() => rows.value.filter(r => r.pinned))
  let lastCheck = 0
  let timer: number
  let pending: Snapshot | undefined
  let request: AbortController | undefined

  async function check() {
    if (paused.value || document.hidden || request) return
    lastCheck = Date.now()
    request = new AbortController()
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(12_000)])
    try {
      const bucket = Math.floor(lastCheck / (5 * MINUTE))
      const response = await fetch('./data.json?t=' + bucket, { cache: 'no-cache', signal })
      if (!response.ok) throw Error()
      const next: unknown = await response.json()
      if (!isSnapshot(next)) throw Error()
      if (next.checkedAt > snapshot.value.checkedAt) {
        if (paused.value) pending = next
        else snapshot.value = next
      }
      offline.value = false
    } catch {
      offline.value = true
    } finally {
      request = undefined
    }
  }

  function tick() {
    if (paused.value || document.hidden) return
    now.value = tickAt(Date.now())
    if (pending) {
      snapshot.value = pending
      pending = undefined
    }
    if (Date.now() - lastCheck >= (offline.value ? MINUTE : 5 * MINUTE)) void check()
  }

  function toggle() {
    paused.value = !paused.value
    if (!paused.value) tick()
  }

  onMounted(() => {
    timer = window.setInterval(tick, TICK)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('online', check)
    tick()
  })

  onUnmounted(() => {
    request?.abort()
    clearInterval(timer)
    document.removeEventListener('visibilitychange', tick)
    window.removeEventListener('online', check)
  })
  return { snapshot, now, rows, pinned, paused, toggle, offline, check }
}
