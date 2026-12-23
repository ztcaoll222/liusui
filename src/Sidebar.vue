<script setup lang="ts">
import { computed } from 'vue'
import { CalendarClock, ChevronRight } from '@lucide/vue'
import GameIcon from './GameIcon.vue'
import DispatchList from './DispatchList.vue'
import type { Bulletin } from './news'
import { byId } from './catalog'
import type { GameEvent } from './types'
import { dateTime } from './time'

const props = defineProps<{ now: number, news: Bulletin[], upcoming: GameEvent[], calendar: boolean }>()
const emit = defineEmits<{ open: [id: string], calendar: [] }>()
const next = computed(() => props.upcoming.filter(e => byId.has(e.id)).slice(0, 4))
</script>

<template>
  <aside class="side">
    <DispatchList :news="news" :now="now" @open="emit('open', $event)" />
    <section v-if="!calendar && next.length" class="panel upcoming">
      <div class="panel-heading">
        <h2><CalendarClock :size="19" />下场预告</h2>
        <button class="text-btn" @click="emit('calendar')">看日历<ChevronRight :size="15" /></button>
      </div>
      <button v-for="e in next" :key="e.id + e.kind + e.at" class="teaser" @click="emit('open', e.id)">
        <GameIcon :game="byId.get(e.id)!" />
        <span><strong>{{ byId.get(e.id)!.name }}</strong><small>{{ e.approximate ? '约 ' : '' }}{{ dateTime(e.at) }} {{ e.kind === 'pool' ? '换池' : '版本更新' }}</small></span>
        <ChevronRight :size="16" />
      </button>
    </section>
  </aside>
</template>
