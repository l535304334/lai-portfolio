<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { ArrowUp } from 'lucide-vue-next'

const visible = ref(false)

function handleScroll() {
  visible.value = window.scrollY > 400
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'smooth' })
  document.getElementById('main')?.focus({ preventScroll: true })
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})
</script>

<template>
  <Transition name="backtotop">
    <button
      v-if="visible"
      type="button"
      class="back-to-top"
      aria-label="回到顶部"
      title="回到顶部"
      @click="scrollToTop"
    >
      <ArrowUp :size="20" :stroke-width="1.75" aria-hidden="true" />
    </button>
  </Transition>
</template>

<style scoped>
/* System as Artifact — BackToTop
 * Kimi 第 6 原则：圆形 + 发丝边 + 内描边建立材质感
 * spring easing 作为唯一允许的弹性动画 */
.back-to-top {
  position: fixed;
  right: var(--space-6);
  bottom: var(--space-12);
  z-index: 50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  border: 1px solid var(--color-border-strong);
  box-shadow: var(--shadow-card);
  transition:
    color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.back-to-top:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
  transform: translateY(-2px);
}

.back-to-top:active {
  transform: translateY(0);
}

.back-to-top:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* 入场动画 — spring easing */
.backtotop-enter-active,
.backtotop-leave-active {
  transition:
    opacity var(--transition-normal) var(--ease-out),
    transform var(--transition-normal) var(--ease-out);
}

.backtotop-enter-from,
.backtotop-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.9);
}

@media (max-width: 767px) {
  .back-to-top {
    right: var(--space-4);
    bottom: var(--space-6);
    width: 2.25rem;
    height: 2.25rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-to-top {
    transition: color var(--transition-fast), border-color var(--transition-fast);
  }

  .back-to-top:hover {
    transform: none;
  }
}
</style>
