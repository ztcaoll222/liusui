<script setup lang="ts">
import { X } from '@lucide/vue'
import { onMounted, onBeforeUnmount, useTemplateRef } from 'vue'

defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const panel = useTemplateRef('panel')
onMounted(() => panel.value?.showModal())
onBeforeUnmount(() => panel.value?.close())
</script>

<template>
  <dialog ref="panel" :aria-label="title" @cancel.prevent="emit('close')" @click.self="emit('close')">
    <div class="dialog-body">
      <header class="dialog-top">
        <h2>{{ title }}</h2>
        <button class="round" type="button" aria-label="关闭" @click="emit('close')"><X :size="19" /></button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
