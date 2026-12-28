<script setup lang="ts">
import { onMounted, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import CommandBar from '@/components/common/CommandBar.vue'
import { useTheme } from '@/composables/useTheme'
import { syncLensFromQuery } from '@/composables/useRoleLens'
import { initBriefMode } from '@/composables/useBriefMode'

const { ensureListener } = useTheme()
const route = useRoute()

function syncLensFromAddress(): void {
  try {
    syncLensFromQuery(new URLSearchParams(window.location.search).get('lens') ?? undefined)
  } catch {
    // URL 不可读时保持当前内存状态
  }
}

watch(
  () => route.query.lens,
  (value) => {
    if (typeof value === 'string') syncLensFromQuery(value)
  },
  { immediate: true },
)

onMounted(() => {
  ensureListener()
  initBriefMode()
  window.addEventListener('popstate', syncLensFromAddress)
})

onUnmounted(() => {
  window.removeEventListener('popstate', syncLensFromAddress)
})
</script>

<template>
  <DefaultLayout />
  <CommandBar />
</template>
