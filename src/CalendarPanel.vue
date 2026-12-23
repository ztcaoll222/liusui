<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CalendarDays, ChevronRight, SearchX } from '@lucide/vue'
import GameIcon from './GameIcon.vue'
import { byId } from './catalog'
import { eventLabel } from './board'
import { DAY, dayStart, hm, shortDate } from './time'
import type { GameEvent } from './types'

const props = defineProps<{ events: GameEvent[], now: number, query: string }>()
const emit = defineEmits<{ open: [id: string], reset: [] }>()
const filter = shallowRef<'all' | 'pool' | 'version'>('all')
const tabs = [
  { key: 'all', title: '全部' }, { key: 'version', title: '版本' }, { key: 'pool', title: '卡池' },
] as const
const sections = computed(() => {
  const groups = new Map<number, GameEvent[]>()
  const day = dayStart(props.now)
  const filtered = props.events.filter(e => e.at >= day - 14 * DAY && (filter.value === 'all' || filter.value === e.kind))
  for (const e of filtered.sort((a, b) => a.at - b.at)) {
    const key = dayStart(e.at)
    const group = groups.get(key) ?? []
    group.push(e)
    groups.set(key, group)
  }
  const days = [...groups.keys()]
  const sorted = [day, ...days.filter(at => at > day), ...days.filter(at => at < day).reverse()]
  return sorted.filter(d => groups.has(d)).map(at => ({
    at, list: groups.get(at)!, title: at === day ? '今天' : at === day + DAY ? '明天' : at > day ? '即将开启' : '近期动态',
  }))
})
</script>

<template>
  <section class="panel calendar-panel">
    <div class="panel-heading">
      <h2><CalendarDays :size="20" />更新日历</h2>
      <div class="options">
        <button v-for="t in tabs" :key="t.key" :aria-pressed="filter === t.key"
          @click="filter = t.key">{{ t.title }}</button>
      </div>
    </div>
    <p class="calendar-note">酒馆戏单按北京时间编排，收录未来排期和近两周动态。「约」为推算时间，以官方公告为准。</p>
    <div v-for="s in sections" :key="s.at" class="schedule">
      <h3>{{ shortDate(s.at) }} <span>{{ s.title }}</span></h3>
      <button v-for="e in s.list" :key="e.id + e.kind + e.at" class="schedule-line" @click="emit('open', e.id)">
        <time>{{ e.approximate ? '约 ' : '' }}{{ hm(e.at) }}</time>
        <GameIcon :game="byId.get(e.id)!" />
        <span class="name">
          <span><strong>{{ byId.get(e.id)!.name }}</strong><span class="badge" :class="e.kind">{{ eventLabel(e) }}</span></span>
          <span class="subject">{{ e.source === 'apple' ? 'v' : '' }}{{ e.title }}</span>
        </span>
        <ChevronRight :size="17" />
      </button>
    </div>
    <div v-if="!sections.length" class="empty">
      <SearchX :size="32" /><strong>暂无匹配的排期</strong>
      <p>这页戏单还空着。也可能是酒保漏记了。</p>
      <button class="soft" @click="filter = 'all'; emit('reset')">查看全部排期</button>
    </div>
  </section>
</template>
