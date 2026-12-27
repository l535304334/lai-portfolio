<script setup lang="ts">
import { computed } from 'vue'
import { Monitor, Moon, Sun } from 'lucide-vue-next'
import { useTheme } from '@/composables/useTheme'

const { mode, cycleMode } = useTheme()

const icon = computed(() => {
  switch (mode.value) {
    case 'light':
      return Sun
    case 'dark':
      return Moon
    case 'system':
      return Monitor
  }
})

const label = computed(() => {
  switch (mode.value) {
    case 'light':
      return '暖纸浅色 · 点击切换至炭黑深色'
    case 'dark':
      return '炭黑深色 · 点击切换至跟随系统'
    case 'system':
      return '跟随系统 · 点击切换至暖纸浅色'
  }
})
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="`主题：${label}（暖纸浅色 → 炭黑深色 → 跟随系统）`"
    :title="label"
    @click="cycleMode"
  >
    <component :is="icon" :size="15" :stroke-width="1.85" aria-hidden="true" />
  </button>
</template>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  margin-left: 4px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  transition: color var(--transition-fast), border-color var(--transition-fast), background-color var(--transition-fast);
}

.theme-toggle:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}
</style>
