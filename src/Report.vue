<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'
import { Check, Copy, Download } from '@lucide/vue'
import { money, type Row } from './board'
import { fullDate, hm } from './time'
import { drawReport } from './drawReport'

const props = defineProps<{ rows: Row[], now: number }>()
const image = shallowRef('')
const error = shallowRef('')
const copied = shallowRef(false)
const date = fullDate(props.now) + ' ' + hm(props.now)
const name = '水麦数据-模拟战报-' + date.replace(/[: ]/g, '-') + '.png'
const text = ['水麦数据 · 二游流水榜', date + ' 北京时间', ...props.rows.map(r =>
  '#' + r.rank + ' ' + r.game.name + '  ¥' + money(r.amount) + '（昨收第 ' + r.closingRank + ' 名）' + (r.aboutToDrop ? ' 即将飞榜' : '')),
'全榜均为模拟流水，不代表实际收入。', location.href.split(/[?#]/)[0]].join('\n')
const manual = shallowRef(false)
let disposed = false

async function copy() {
  try {
    await navigator.clipboard.writeText(text)
    copied.value = true
  } catch {
    manual.value = true
  }
}
onMounted(async () => {
  try {
    const blob = await drawReport(props.rows, date)
    if (!disposed) image.value = URL.createObjectURL(blob)
  } catch {
    error.value = '战报图片暂时无法生成，可复制文字版。'
  }
})
onUnmounted(() => {
  disposed = true
  if (image.value) URL.revokeObjectURL(image.value)
})
</script>

<template>
  <div class="report">
    <img v-if="image" :src="image" alt="水麦数据娱乐模拟战报，前十名实时流水和昨日名次" />
    <p v-else>{{ error || '正在加盖虚构公章…' }}</p>
    <p v-if="image" class="disclaimer">截取 {{ hm(now) }} 的全榜前十名，可长按图片保存。</p>
    <textarea v-if="manual" readonly aria-label="长按复制文字战报" :value="text" @focus="($event.target as HTMLTextAreaElement).select()" />
    <div class="report-actions">
      <button class="soft" @click="copy">
        <Check v-if="copied" :size="16" /><Copy v-else :size="16" />{{ copied ? '已复制' : '复制文字' }}
      </button>
      <a v-if="image" :href="image" :download="name" class="primary"><Download :size="16" />保存图片</a>
    </div>
  </div>
</template>
