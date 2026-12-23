<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Radio, RefreshCw } from '@lucide/vue'
import { hm, MINUTE } from './time'
import type { Bulletin } from './news'

const props = defineProps<{ news: Bulletin[], now: number, compact?: boolean }>()
defineEmits<{ open: [id: string] }>()
const batch = shallowRef(0)
const stories = computed(() => props.news.slice(batch.value * 4, batch.value * 4 + 4))
</script>

<template>
  <section class="dispatch" :class="{ panel: !compact }">
    <div class="panel-heading">
      <h2 v-if="!compact"><Radio :size="20" />酒馆快讯</h2>
      <span v-else>吧台速记 · 三杯以后的消息</span>
      <button class="text-btn" @click="batch = (batch + 1) % Math.ceil(news.length / 4)"><RefreshCw :size="13" />换一批</button>
    </div>
    <ol>
      <li v-for="(item, idx) in stories" :key="item.game.id + item.text">
        <time>{{ hm(item.at) }}</time>
        <span v-if="idx === 0" class="news-label">{{ now - item.at < MINUTE ? '刚刚' : '热议' }}</span>
        <p><button @click="$emit('open', item.game.id)">{{ item.game.name }}</button>{{ item.text }}</p>
      </li>
    </ol>
    <p class="byline">假面愚者供稿 · 以上快讯均为虚构</p>
  </section>
</template>
