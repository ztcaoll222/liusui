<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChartNoAxesColumn, HeartCrack, Pause, Play, SearchX, Star } from '@lucide/vue'
import { money, reason, signed, type Row } from './board'
import { chinaTime, dayStart, hm, shortDate } from './time'
import GameIcon from './GameIcon.vue'
import TrendLine from './TrendLine.vue'

const props = defineProps<{
  now: number
  rows: Row[]
  paused: boolean
  query: string
  saved: Set<string>
  favorites: boolean
}>()
const emit = defineEmits<{ open: [id: string], star: [id: string], toggle: [], reset: [] }>()
const limit = shallowRef(15)
const shown = computed(() => props.rows.slice(0, limit.value))

function dateText(row: Row) {
  if (!row.last) return ''
  const isToday = row.last.at >= dayStart(props.now)
  return (isToday && row.last.approximate ? '约 ' : '') + (isToday ? hm : shortDate)(row.last.at)
}
</script>

<template>
  <section class="panel board" aria-label="实时流水排行榜">
    <div class="panel-heading">
      <h2><ChartNoAxesColumn :size="21" :stroke-width="2.8" />{{ favorites ? '我的关注' : query ? '搜索结果' : '实时排行' }}
        <span class="game-count"><em>国区 iOS</em>{{ rows.length }} 款</span>
      </h2>
      <div class="clock" :class="{ paused }">
        <i class="live" />{{ paused ? '已暂停' : '实时更新' }}
        <time>{{ chinaTime(now).slice(11, 19) }}</time>
        <button class="round" :aria-label="paused ? '继续模拟' : '暂停模拟'" :title="paused ? '继续模拟' : '暂停模拟'" @click="emit('toggle')">
          <Play v-if="paused" :size="14" fill="currentColor" /><Pause v-else :size="14" fill="currentColor" />
        </button>
      </div>
    </div>

    <div v-if="rows.length">
      <div class="board-grid board-labels" aria-hidden="true">
        <span>排名</span><span>应用</span><span>实时流水（元）</span>
        <span class="trend">24h 走势</span><span class="change">1h 涨跌</span><span class="watch">关注</span>
      </div>
      <TransitionGroup tag="ol" :css="false" move-class="ranks-move" class="entries">
        <li v-for="row in shown" :key="row.game.id" class="board-grid entry"
          :data-game="row.game.id" :data-rank="row.rank">
          <span class="rank">
            <i v-if="row.rank <= 3" class="medal" :class="'medal-' + row.rank"><span class="sr">{{ row.rank }}</span></i>
            <template v-else>{{ row.rank }}</template>
            <span v-if="row.closingRank !== row.rank" class="rank-diff"
              :class="row.closingRank > row.rank ? 'gain' : 'loss'"
              :title="'昨日收盘第 ' + row.closingRank + ' 名'">
              {{ row.closingRank > row.rank ? '▲' : '▼' }}{{ Math.abs(row.closingRank - row.rank) }}
            </span>
          </span>
          <button class="game" :aria-label="'第 ' + row.rank + ' 名，查看' + row.game.name + '详情'" @click="emit('open', row.game.id)">
            <GameIcon :game="row.game" :eager="row.rank <= 8" />
            <span class="name">
              <span class="name-line">
                <strong>{{ row.game.name }}</strong>
                <span v-if="row.passes.length" class="badge over-tag" :title="hm(row.passes[0].since) + ' 起超过' + row.passes[0].app.name">
                  {{ row.passes[0].app.tag }}
                </span>
              </span>
              <span class="event-desc">
                <span v-if="row.aboutToDrop" class="drop-tag"
                  :title="row.updatedToday ? '次日较收盘回落 10 位，跨日超抖则顺延' : '本轮超抖结束后较昨收回落 10 位'">即将飞榜</span>
                <span class="event-kind">{{ reason(row) }}</span>
                <span class="event-date">{{ dateText(row) }}</span>
              </span>
            </span>
          </button>
          <span class="amount">
            <b><span>¥</span>{{ money(row.amount) }}</b>
            <span class="mobile-delta" :class="row.percent >= 0 ? 'gain' : 'loss'">{{ signed(row.percent) }}</span>
          </span>
          <span class="trend"><TrendLine :values="row.history" :up="row.percent >= 0" /></span>
          <span class="change" :class="row.percent >= 0 ? 'gain' : 'loss'">{{ signed(row.percent) }}</span>
          <button class="star" :class="{ saved: saved.has(row.game.id) }"
            :aria-label="(saved.has(row.game.id) ? '取消关注' : '关注') + row.game.name"
            :aria-pressed="saved.has(row.game.id)" @click="emit('star', row.game.id)">
            <Star :size="18" :fill="saved.has(row.game.id) ? 'currentColor' : 'none'" />
          </button>
        </li>
      </TransitionGroup>
      <div class="load-more">
        <button v-if="rows.length > limit" class="soft" @click="limit += 20">查看更多（{{ limit }} / {{ rows.length }}）</button>
        <span v-else>账本到此为止。再往下是愚者们的酒钱。</span>
      </div>
    </div>
    <div v-else class="empty">
      <SearchX v-if="query" :size="32" /><HeartCrack v-else :size="32" />
      <strong>{{ query ? '没有匹配的游戏或应用' : '看客，你还没选好主队' }}</strong>
      <p>{{ query ? '换个简称试试，也可以试试「星铁」。' : '点亮榜单右侧的星标，酒馆会在这台设备上给它留座。' }}</p>
      <button class="soft" @click="emit('reset')">{{ query ? '清除搜索' : '去看全部游戏' }}</button>
    </div>
  </section>
</template>
