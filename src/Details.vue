<script setup lang="ts">
import { computed } from 'vue'
import { Star } from '@lucide/vue'
import { money, signed, reason, type Row } from './board'
import type { GameEvent } from './types'
import { DAY, hm } from './time'
import GameIcon from './GameIcon.vue'
import EventLine from './EventLine.vue'
import TrendLine from './TrendLine.vue'

const props = defineProps<{ row: Row, events: GameEvent[], now: number, saved: boolean }>()
defineEmits<{ star: [] }>()
const recent = computed(() => props.events.filter(e => e.id === props.row.game.id
  && (e.at >= props.now - 15 * DAY || e === props.row.version || e === props.row.pool))
  .sort((a, b) => b.at - a.at))
const upcoming = computed(() => recent.value.filter(e => e.at > props.now).reverse())
const past = computed(() => recent.value.filter(e => e.at <= props.now))
const labels = computed(() => [24, 18, 12, 6, 0].map(v => hm(props.now - DAY / 24 * v)))
</script>

<template>
  <div class="detail-title">
    <GameIcon :game="row.game" eager />
    <div><h3>{{ row.game.name }}</h3>
      <p>全榜第 {{ row.rank }} 名{{ row.pinned ? ' · ' + reason(row) + '置顶' : '' }}</p>
    </div>
    <button class="star" :class="{ saved }" :aria-pressed="saved" :aria-label="saved ? '取消关注' : '关注'"
      @click="$emit('star')"><Star :size="21" :fill="saved ? 'currentColor' : 'none'" /></button>
  </div>
  <section class="plot">
    <header>
      <div><p>模拟流水（元）</p><strong>¥{{ money(row.amount) }}</strong></div>
      <div><p>近 1 小时</p>
        <b :class="row.percent >= 0 ? 'gain' : 'loss'">{{ signed(row.percent) }}</b></div>
    </header>
    <div class="plot-grid"><TrendLine :values="row.history" :up="row.percent >= 0" large /></div>
    <div class="xlabels"><span v-for="(label, i) in labels" :key="i">{{ i === 0 ? '昨日 ' : '' }}{{ label }}</span></div>
  </section>
  <p class="disclaimer">近 24 小时走势为虚构数据，仅供娱乐。</p>
  <section v-if="upcoming.length" class="details-list">
    <h3>登顶预告</h3>
    <EventLine v-for="e in upcoming" :key="e.at + e.title" :event="e" :now="now" />
  </section>
  <section class="details-list">
    <h3>版本与卡池</h3>
    <EventLine v-for="e in past" :key="e.at + e.title" :event="e" :now="now" />
    <p v-if="!row.pool && !upcoming.length" class="disclaimer">暂未收录该游戏的卡池排期，仍会跟踪国区 iOS 版本。</p>
  </section>
</template>
