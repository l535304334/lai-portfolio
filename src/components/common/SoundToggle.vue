<script setup lang="ts">
import { computed } from 'vue'
import { Volume2, VolumeX } from 'lucide-vue-next'
import { useSound } from '@/composables/useSound'

const { soundEnabled, toggleSound, playSound } = useSound()

const icon = computed(() => (soundEnabled.value ? Volume2 : VolumeX))

const label = computed(() =>
  soundEnabled.value
    ? '微触感音效已开（机械继电器 / 确认音 · 点击静音）'
    : '开启微触感音效',
)

function onToggle(): void {
  const wasEnabled = soundEnabled.value
  toggleSound()
  // 仅在「开启」这一下播放一次 relay 作为试听确认；关闭时不发声
  if (!wasEnabled) playSound('relay')
}
</script>

<template>
  <button
    type="button"
    class="sound-toggle"
    :aria-label="label"
    :aria-pressed="soundEnabled ? 'true' : 'false'"
    :title="label"
    data-sound-toggle
    @click="onToggle"
  >
    <component :is="icon" :size="15" :stroke-width="1.85" aria-hidden="true" />
  </button>
</template>

<style scoped>
.sound-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    background-color var(--transition-fast);
}

.sound-toggle:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
  background-color: var(--color-accent-subtle);
}

.sound-toggle[aria-pressed='true'] {
  color: var(--color-accent);
  border-color: var(--color-accent-border, var(--color-accent));
  background-color: var(--color-accent-subtle);
}

.sound-toggle[aria-pressed='true']:hover {
  color: var(--color-accent-hover);
  border-color: var(--color-accent-hover);
}
</style>
