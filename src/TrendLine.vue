<script setup lang="ts">
import { computed, useId } from 'vue'

const props = defineProps<{ values: number[], up: boolean, large?: boolean }>()
const id = 'plot-' + useId()
const w = computed(() => props.large ? 480 : 106)
const h = computed(() => props.large ? 125 : 34)
const points = computed(() => {
  const low = Math.min(...props.values)
  const high = Math.max(...props.values)
  const spread = high - low
  return props.values.map((n, i) => {
    const x = i * (w.value - 6) / Math.max(1, props.values.length - 1) + 2
    const y = spread ? (h.value - 9) * (1 - (n - low) / spread) + 4 : h.value / 2
    return [x.toFixed(1), y.toFixed(1)]
  })
})
const path = computed(() => 'M' + points.value.map(p => p.join(',')).join(' L'))
const last = computed(() => points.value.at(-1)!)
</script>

<template>
  <svg class="trend-line" :class="up ? 'gain' : 'loss'" aria-hidden="true" :viewBox="'0 0 ' + w + ' ' + h" preserveAspectRatio="none">
    <defs>
      <linearGradient :id="id" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" stop-color="currentColor" stop-opacity=".22" />
        <stop offset="1" stop-color="currentColor" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path :d="path + ' V' + h + ' H2 Z'" :fill="'url(#' + id + ')'" />
    <path :d="path" stroke="currentColor" :stroke-width="large ? 2.4 : 1.65" fill="none" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" />
    <circle :cx="last[0]" :cy="last[1]" :r="large ? 3.8 : 2.5" fill="currentColor" />
  </svg>
</template>
