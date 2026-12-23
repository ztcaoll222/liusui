<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef, useTemplateRef } from 'vue'
import { CalendarDays, ChartNoAxesColumn, ChevronRight, CircleHelp, Radio, Search, Share2, Star, X } from '@lucide/vue'
import { benchmarkById, byId, entryById } from './catalog'
import { searchGames } from './board'
import { useBoard } from './useBoard'
import { HOUR, dateTime, fullDate } from './time'
import Ranking from './Ranking.vue'
import Sidebar from './Sidebar.vue'
import DispatchList from './DispatchList.vue'
import { bulletins } from './news'
import CalendarPanel from './CalendarPanel.vue'
import DialogBox from './DialogBox.vue'
import Details from './Details.vue'
import Rules from './Rules.vue'
import Report from './Report.vue'
import type { Row } from './board'

type Tab = 'board' | 'calendar' | 'favorites'
const tabs = [
  { key: 'board', name: '流水榜', icon: ChartNoAxesColumn },
  { key: 'calendar', name: '更新日历', icon: CalendarDays },
  { key: 'favorites', name: '我的关注', icon: Star },
] as const
const messages = { rule: '假面愚者的统计口径', game: '游戏详情', report: '酒馆战报', news: '酒馆快讯' }
const storeKey = 'shuimai.favorites.v1'
function restore(): Set<string> {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(storeKey) || '[]')
    if (Array.isArray(list)) return new Set(list.filter(id => entryById.has(id)))
  } catch { /* Storage is optional. */ }
  return new Set()
}

const { rows, paused, now, toggle, snapshot, offline, check } = useBoard()
const news = computed(() => bulletins(rows.value, now.value))
const headline = computed(() => {
  // Rotate on the same clock as the board, so pressing pause also stops the ticker.
  return news.value[Math.floor(now.value / 12_000) % 4] ?? news.value[0]
})
const tab = shallowRef<Tab>('board')
const query = shallowRef('')
const search = useTemplateRef('search')
const saved = shallowRef(restore())
const modal = shallowRef<keyof typeof messages>()
const selectedId = shallowRef('')
const report = shallowRef<{ now: number, rows: Row[] }>()
const selected = computed(() => rows.value.find(r => r.game.id === selectedId.value))
const selectedApp = computed(() => benchmarkById.get(selectedId.value))
const notice = shallowRef('')
const cleanQuery = computed(() => query.value.trim())
const late = computed(() => now.value - snapshot.value.checkedAt > 6 * HOUR)
const upcoming = computed(() => snapshot.value.events.filter(e => byId.has(e.id) && e.at > now.value).sort((a, b) => a.at - b.at))
const matches = computed(() => rows.value.filter(r => searchGames(r.game, cleanQuery.value)
  && (tab.value !== 'favorites' || saved.value.has(r.game.id))))
const calendarEvents = computed(() => {
  const ids = new Set(matches.value.map(r => r.game.id).filter(id => byId.has(id)))
  return snapshot.value.events.filter(e => ids.has(e.id))
})
let timeout: number
function toast(text: string) {
  notice.value = text
  window.clearTimeout(timeout)
  timeout = window.setTimeout(() => { notice.value = '' }, 2200)
}
function star(id: string) {
  const next = new Set(saved.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  saved.value = next
  try {
    localStorage.setItem(storeKey, JSON.stringify([...next]))
    toast(next.has(id) ? '已关注 ' + entryById.get(id)?.name : '已取消关注')
  } catch {
    toast('浏览器限制了存储，本次关注变动仅在当前页面生效')
  }
}
function open(id: string) {
  selectedId.value = id
  modal.value = 'game'
}
function share() {
  report.value = { now: now.value, rows: rows.value.slice(0, 10) }
  modal.value = 'report'
}
function switchTo(next: Tab) {
  tab.value = next
  query.value = ''
  window.scrollTo({ top: 0 })
}
function keydown(event: KeyboardEvent) {
  if (modal.value || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return
  if (event.key === '/' && document.activeElement !== search.value) {
    event.preventDefault()
    search.value?.focus()
  }
  if (event.key === 'Escape') {
    query.value = ''
    search.value?.blur()
  }
}
function syncSaved(e: StorageEvent) {
  if (e.key === storeKey || e.key === null) saved.value = restore()
}
onMounted(() => {
  window.addEventListener('keydown', keydown)
  window.addEventListener('storage', syncSaved)
})
onUnmounted(() => {
  window.removeEventListener('keydown', keydown)
  window.removeEventListener('storage', syncSaved)
  clearTimeout(timeout)
})
</script>

<template>
  <header class="masthead">
    <div class="wrap menu">
      <a class="brand" href="./" @click.prevent="switchTo('board')"><img src="/whale.png" alt="" />水麦数据</a>
      <nav aria-label="主要功能">
        <button v-for="t in tabs" :key="t.key" :aria-current="tab === t.key ? 'page' : undefined" @click="switchTo(t.key)">
          <component :is="t.icon" :size="17" :stroke-width="2.2" />{{ t.name }}
        </button>
      </nav>
      <div class="finder" role="search">
        <Search :size="17" />
        <input ref="search" v-model="query" type="search" maxlength="64" aria-label="搜索游戏或应用" placeholder="游戏 / 应用" autocomplete="off" />
        <button v-if="query" aria-label="清空搜索" @click="query = ''; search?.focus()"><X :size="15" /></button>
        <kbd v-else>/</kbd>
      </div>
      <button class="rules-btn" aria-label="统计口径" @click="modal = 'rule'">
        <CircleHelp :size="18" /><span>统计口径</span>
      </button>
    </div>
  </header>

  <main class="wrap">
    <section class="hero">
      <div class="hero-copy">
        <h1>二游流水榜</h1>
        <p>假面愚者做账，阿哈对账。<span>对不上就对了。</span></p>
        <div class="hero-cta">
          <button class="primary" @click="share"><Share2 :size="16" />生成战报</button>
          <span><CalendarDays :size="15" />{{ fullDate(now) }}</span>
        </div>
      </div>
    </section>

    <div v-if="offline || late" class="warning" role="status">
      {{ offline ? '排期连接中断' : '排期更新延迟' }}，继续使用 {{ dateTime(snapshot.checkedAt) }} 的快照。
      <button @click="check">重新检查</button>
    </div>
    <button v-if="headline && tab === 'board' && !cleanQuery" class="ticker" aria-label="展开酒馆快讯" @click="modal = 'news'">
      <Radio :size="17" />
      <span><strong>{{ headline.game.name }}</strong>{{ headline.text }}</span>
      <ChevronRight :size="16" />
    </button>
    <div class="layout">
      <CalendarPanel v-if="tab === 'calendar'" :query="cleanQuery" :now="now" :events="calendarEvents" @open="open" @reset="query = ''" />
      <Ranking v-else :now="now" :rows="matches" :paused="paused" :saved="saved" :query="cleanQuery"
        :favorites="tab === 'favorites'" @open="open" @star="star" @toggle="toggle"
        @reset="cleanQuery ? query = '' : switchTo('board')" />
      <Sidebar :news="news" :now="now" :upcoming="upcoming" :calendar="tab === 'calendar'"
        @open="open" @calendar="switchTo('calendar')" />
    </div>
  </main>

  <footer class="wrap footer">
    <span>假面愚者 · 酒馆出品｜同人恶搞，流水与快讯均为虚构。</span>
    <span>排期同步 {{ dateTime(snapshot.checkedAt) }}（北京时间）</span>
    <a href="./third-party.txt" target="_blank" rel="noopener noreferrer">素材许可</a>
    <a href="https://github.com/ztcaoll222/liusui" target="_blank" rel="noopener noreferrer">项目源码</a>
  </footer>

  <DialogBox v-if="modal" :title="modal === 'game' && selectedApp ? '应用详情' : messages[modal]" @close="modal = undefined">
    <Rules v-if="modal === 'rule'" :snapshot="snapshot" />
    <DispatchList v-else-if="modal === 'news'" compact :news="news" :now="now" @open="open" />
    <Details v-else-if="modal === 'game' && selected" :row="selected" :events="snapshot.events" :rows="rows"
      :now="now" :saved="saved.has(selectedId)" @star="star(selectedId)" />
    <Report v-else-if="modal === 'report' && report" :rows="report.rows" :now="report.now" />
    <div v-if="notice" class="toast" role="status">{{ notice }}</div>
  </DialogBox>
  <div v-if="!modal && notice" class="toast" role="status">{{ notice }}</div>
</template>
