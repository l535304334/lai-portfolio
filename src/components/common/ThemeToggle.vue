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
      return '浅色模式（点击切换深色）'
    case 'dark':
      return '深色模式（点击跟随系统）'
    case 'system':
      return '跟随系统（点击切换浅色）'
  }
})
</script>

<template>
  <button
    type="button"
    class="theme-toggle"
    :aria-label="label"
    :title="label"
    @click="cycleMode"
  >
    <component :is="icon" :size="15" :stroke-width="1.75" aria-hidden="true" />
  </button>
</template>

<style scoped>
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: var(--radius-xs);
  color: var(--color-text-muted);
  transition: color var(--transition-fast), background-color var(--transition-fast);
}

.theme-toggle:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface);
}
</style>
