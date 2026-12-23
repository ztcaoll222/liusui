<script setup lang="ts">
import { computed } from 'vue'
import { Star } from '@lucide/vue'
import { money, overtakeTime, signed, type Row } from './board'
import { benchmarkById, douyin } from './catalog'
import type { GameEvent } from './types'
import { DAY, HOUR, hm } from './time'
import GameIcon from './GameIcon.vue'
import EventLine from './EventLine.vue'
import TrendLine from './TrendLine.vue'

const props = defineProps<{ row: Row, events: GameEvent[], rows: Row[], now: number, saved: boolean }>()
defineEmits<{ star: [] }>()
const app = computed(() => benchmarkById.get(props.row.game.id))
const streak = computed(() => props.row.passes.find(p => p.app.id === douyin.id))
const duels = computed(() => {
  if (app.value) return props.rows.flatMap(r => {
    const pass = r.passes.find(p => p.app.id === props.row.game.id)
    return pass ? [{ name: r.game.name, since: pass.since, gap: r.amount - props.row.amount }] : []
  })
  return props.row.passes.map(p => ({
    name: p.app.name, since: p.since,
    gap: props.row.amount - props.rows.find(r => r.game.id === p.app.id)!.amount,
  }))
})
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
  <p v-if="row.blockedBy" class="drop-note">本轮未超过{{ row.blockedBy.name }}。胜方署名 KG，败方也署名 KG。酒保已退回战报，要求双方写全称。</p>
  <section v-if="app || duels.length" class="details-list">
    <h3>{{ app ? '守擂记录' : '超车计时' }}</h3>
    <p v-if="!duels.length" class="disclaimer">暂无冲榜游戏超过{{ row.game.name }}。两桌股东已一致同意，今天只看游戏分榜。</p>
    <table v-else class="duels">
      <thead><tr><th>{{ app ? '领先的游戏' : '已超过' }}</th><th>连续领先</th><th>领先金额</th></tr></thead>
      <tbody>
        <tr v-for="d in duels" :key="d.name">
          <td>{{ d.name }}</td><td>{{ overtakeTime(d.since, now) }}</td><td>¥{{ money(d.gap) }}</td>
        </tr>
      </tbody>
    </table>
    <p v-if="app" class="disclaimer">{{ app.name }}默认第 {{ app.baseRank }} 名，不参与游戏排期和次日飞榜。只为正在冲榜的游戏计时。</p>
    <p v-else-if="streak" class="disclaimer">
      本轮超抖已拿下 {{ (streak.until - streak.since) / HOUR }} 小时档，{{ hm(streak.until) }}
      {{ streak.until - streak.since === DAY ? '满 24 小时结账' : '再掷一次骰子' }}。
    </p>
    <p v-else class="disclaimer">连续领先自超过各应用时起算。酒保提醒，时长会清零，截图可以传三代。</p>
  </section>
  <p v-if="row.aboutToDrop && !row.updatedToday" class="drop-note">
    <span class="drop-tag">即将飞榜</span> 跨日超抖中。昨收第 {{ row.closingRank }}，本轮结束后回落 10 位。酒保说可以续杯，不能赖账。
  </p>
  <p v-else-if="row.aboutToDrop" class="drop-note">
    <span class="drop-tag">即将飞榜</span> 明日零点预计较今晚收盘回落 10 位。若仍在超抖，本轮结束后再结账。
  </p>
  <p v-else-if="row.updatedYesterday && !row.updatedToday && row.rank - row.closingRank === 10" class="drop-note">
    买量一停，连夜飞榜。昨收第 {{ row.closingRank }}，今报第 {{ row.rank }}。愚者们管这叫「自然流量压力测试」。阿哈管这叫下半场。
  </p>
  <section v-if="upcoming.length" class="details-list">
    <h3>下一幕 · 冲榜预告</h3>
    <EventLine v-for="e in upcoming" :key="e.at + e.title" :event="e" :now="now" />
  </section>
  <section v-if="!app" class="details-list">
    <h3>版本与卡池</h3>
    <EventLine v-for="e in past" :key="e.at + e.title" :event="e" :now="now" />
    <p v-if="!row.pool && !upcoming.some(e => e.kind === 'pool')" class="disclaimer">暂未收录该游戏的卡池排期，仍会跟踪国区 iOS 版本。</p>
  </section>
</template>
