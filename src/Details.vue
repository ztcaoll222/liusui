<script setup lang="ts">
import { computed } from 'vue'
import { Star } from '@lucide/vue'
import { money, signed, type Row } from './board'
import type { GameEvent } from './types'
import { DAY, hm } from './time'
import GameIcon from './GameIcon.vue'
import EventLine from './EventLine.vue'
import TrendLine from './TrendLine.vue'

const props = defineProps<{ row: Row, events: GameEvent[], now: number, saved: boolean }>()
defineEmits<{ star: [] }>()
const appVersion = computed(() => props.events.find(e => e.id === props.row.game.id && e.source === 'apple'))
const recent = computed(() => props.events.filter(e => e.id === props.row.game.id
  && (e.at >= props.now - 15 * DAY || e === props.row.version || e === props.row.pool || e === appVersion.value))
  .sort((a, b) => b.at - a.at))
const upcoming = computed(() => recent.value.filter(e => e.at > props.now).reverse())
const past = computed(() => recent.value.filter(e => e.at <= props.now))
const labels = computed(() => [24, 18, 12, 6, 0].map(v => hm(props.now - DAY / 24 * v)))
</script>

<template>
  <div class="detail-title">
    <GameIcon :game="row.game" eager />
    <div><h3>{{ row.game.name }}</h3>
      <p>实时第 {{ row.rank }} 名 · 昨收第 {{ row.closingRank }} 名</p>
    </div>
    <button class="star" :class="{ saved }" :aria-pressed="saved" :aria-label="saved ? '取消关注' : '关注'"
      @click="$emit('star')"><Star :size="21" :fill="saved ? 'currentColor' : 'none'" /></button>
  </div>
  <section class="plot">
    <header>
      <div><p>实时流水（元）</p><strong>¥{{ money(row.amount) }}</strong></div>
      <div><p>近 1 小时</p>
        <b :class="row.percent >= 0 ? 'gain' : 'loss'">{{ signed(row.percent) }}</b></div>
    </header>
    <div class="plot-grid"><TrendLine :values="row.history" :up="row.percent >= 0" large /></div>
    <div class="xlabels"><span v-for="(label, i) in labels" :key="i">{{ i === 0 ? '昨日 ' : '' }}{{ label }}</span></div>
  </section>
  <p class="disclaimer">近 24 小时走势为虚构数据，仅供娱乐。</p>
  <p v-if="row.aboutToDrop" class="drop-note">
    <span class="drop-tag">即将飞榜</span> 明日零点预计较今晚收盘回落 10 位。酒保提醒各位股东，香槟趁早开，截图趁早存。
  </p>
  <p v-else-if="row.updatedYesterday && !row.updatedToday && row.rank - row.closingRank === 10" class="drop-note">
    买量一停，连夜飞榜。昨收第 {{ row.closingRank }}，今报第 {{ row.rank }}。愚者们管这叫「自然流量压力测试」。阿哈管这叫下半场。
  </p>
  <section v-if="upcoming.length" class="details-list">
    <h3>下一幕 · 登顶预告</h3>
    <EventLine v-for="e in upcoming" :key="e.at + e.title" :event="e" :now="now" />
  </section>
  <section class="details-list">
    <h3>版本与卡池</h3>
    <EventLine v-for="e in past" :key="e.at + e.title" :event="e" :now="now" />
    <p v-if="!row.pool && !upcoming.some(e => e.kind === 'pool')" class="disclaimer">暂未收录该游戏的卡池排期，仍会跟踪国区 iOS 版本。</p>
  </section>
</template>
