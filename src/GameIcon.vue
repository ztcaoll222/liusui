<script setup lang="ts">
import { shallowRef } from 'vue'
import icons from './icons.json'
import type { Game } from './catalog'
import { fraction } from './lottery'

defineProps<{ game: Game, eager?: boolean }>()
const urls: Record<string, string> = icons
const failed = shallowRef<string>()
</script>

<template>
  <span class="game-icon" aria-hidden="true" :style="{ '--hue': Math.round(fraction(game.id) * 270 + 60) }">
    <span>{{ game.name.slice(0, 2) }}</span>
    <img v-if="urls[game.id] && failed !== game.id" :key="game.id" :src="urls[game.id]"
      :loading="eager ? 'eager' : 'lazy'" referrerpolicy="no-referrer" alt="" @error="failed = game.id" />
  </span>
</template>
