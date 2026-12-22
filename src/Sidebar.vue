<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { CalendarClock, ChevronRight, Radio, RefreshCw } from '@lucide/vue'
import GameIcon from './GameIcon.vue'
import { bulletins } from './news'
import { byId } from './catalog'
import type { Row } from './board'
import type { GameEvent } from './types'
import { dateTime, hm, MINUTE } from './time'

const props = defineProps<{ now: number, rows: Row[], upcoming: GameEvent[], calendar: boolean }>()
const emit = defineEmits<{ open: [id: string], calendar: [] }>()
const batch = shallowRef(0)
const stories = computed(() => bulletins(props.rows, props.now).slice(batch.value * 4, batch.value * 4 + 4))
const next = computed(() => props.upcoming.filter(e => byId.has(e.id)).slice(0, 4))
</script>

<template>
  <aside class="side">
    <section class="panel dispatch">
      <div class="panel-heading">
        <h2><Radio :size="20" />水麦快讯</h2>
        <button class="text-btn" @click="batch = (batch + 1) % 3"><RefreshCw :size="13" />换一批</button>
      </div>
      <ol>
        <li v-for="(item, idx) in stories" :key="item.game.id + item.text">
          <time>{{ hm(item.at) }}</time>
          <span v-if="idx === 0" class="news-label">{{ now - item.at < MINUTE ? '刚刚' : '热议' }}</span>
          <p><button @click="emit('open', item.game.id)">{{ item.game.name }}</button>{{ item.text }}</p>
        </li>
      </ol>
      <p class="byline">以上快讯均由本院虚构</p>
    </section>
    <section v-if="!calendar && next.length" class="panel upcoming">
      <div class="panel-heading">
        <h2><CalendarClock :size="19" />登顶预告</h2>
        <button class="text-btn" @click="emit('calendar')">看日历<ChevronRight :size="15" /></button>
      </div>
      <button v-for="e in next" :key="e.id + e.at" class="teaser" @click="emit('open', e.id)">
        <GameIcon :game="byId.get(e.id)!" />
        <span><strong>{{ byId.get(e.id)!.name }}</strong><small>{{ e.approximate ? '约 ' : '' }}{{ dateTime(e.at) }} 换池</small></span>
        <ChevronRight :size="16" />
      </button>
    </section>
  </aside>
</template>
