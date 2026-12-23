<script setup lang="ts">
import { ArrowUpRight, Boxes, PackageOpen } from '@lucide/vue'
import { byId } from './catalog'
import { eventLabel } from './board'
import { sourceText, sourceUrl } from './news'
import { dateTime } from './time'
import type { GameEvent } from './types'

defineProps<{ event: GameEvent, now: number }>()
</script>

<template>
  <div class="event-line">
    <span class="event-symbol" :class="event.kind">
      <Boxes v-if="event.kind === 'version'" :size="17" /><PackageOpen v-else :size="17" />
    </span>
    <div>
      <h4>{{ eventLabel(event) }} · {{ event.source === 'apple' ? 'v' : '' }}{{ event.title }}</h4>
      <p>{{ event.at > now ? '预计 ' : '' }}{{ dateTime(event.at) }}{{ event.approximate ? ' 左右' : '' }}
        <a v-if="byId.has(event.id)" :href="sourceUrl(event, byId.get(event.id)!)" target="_blank" rel="noopener noreferrer">
          {{ sourceText(event) }}<ArrowUpRight :size="12" />
        </a>
      </p>
    </div>
  </div>
</template>
