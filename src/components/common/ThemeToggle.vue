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

const current = computed(() => {
  switch (mode.value) {
    case 'light':
      return '浅色'
    case 'dark':
      return '深色'
    case 'system':
      return '系统'
  }
})

const next = computed(() => {
  switch (mode.value) {
    case 'light':
      return '深色'
    case 'dark':
      return '系统'
    case 'system':
      return '浅色'
  }
})

const title = computed(() => `切换为${next.value}`)
const ariaLabel = computed(() => `主题：${current.value}，切换为${next.value}`)
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="ariaLabel"
    :title="title"
    data-theme-toggle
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
