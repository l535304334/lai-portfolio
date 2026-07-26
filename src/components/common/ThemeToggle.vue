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
      return '当前：亮色（点击切换到暗色）'
    case 'dark':
      return '当前：暗色（点击切换到跟随系统）'
    case 'system':
      return '当前：跟随系统（点击切换到亮色）'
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
    <Transition name="theme-icon" mode="out-in">
      <component :is="icon" :key="mode" :size="18" :stroke-width="1.75" aria-hidden="true" />
    </Transition>
  </button>
</template>

<style scoped>
/* System as Artifact — ThemeToggle
 * 工业精密圆角 + 发丝边 hover + 图标旋转切换 */
.theme-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  border: 1px solid transparent;
  transition:
    color var(--transition-fast) var(--ease-in-out),
    background-color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.theme-toggle:hover {
  color: var(--color-accent);
  background-color: var(--color-surface);
  border-color: var(--color-accent);
  transform: rotate(15deg) scale(1.05);
}

.theme-toggle:active {
  transform: rotate(15deg) scale(0.95);
}

.theme-toggle:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* 图标切换动画 — 旋转 + 淡入淡出 */
.theme-icon-enter-active,
.theme-icon-leave-active {
  transition:
    opacity var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.theme-icon-enter-from {
  opacity: 0;
  transform: rotate(-90deg) scale(0.5);
}

.theme-icon-leave-to {
  opacity: 0;
  transform: rotate(90deg) scale(0.5);
}

@media (prefers-reduced-motion: reduce) {
  .theme-toggle:hover {
    transform: none;
  }

  .theme-icon-enter-active,
  .theme-icon-leave-active {
    transition: opacity var(--transition-fast);
  }

  .theme-icon-enter-from,
  .theme-icon-leave-to {
    transform: none;
  }
}
</style>
