<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { ArrowUp } from 'lucide-vue-next'

/* 2px 环形滚动进度：viewBox 44×44，半径 19.5，圆周长 2πr */
const RADIUS = 19.5
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const visible = ref(false)
const progress = ref(0)

const dashOffset = computed(() => CIRCUMFERENCE * (1 - progress.value / 100))
const title = computed(() => `返回顶部（当前阅读进度 ${progress.value}%）`)

let rafId = 0
let resizeObserver: ResizeObserver | null = null

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

function updateProgress() {
  const doc = document.documentElement
  const scrollTop = window.scrollY || doc.scrollTop || document.body.scrollTop || 0
  // 用布局视口高度计算可滚动距离；与 innerHeight 等价且不受滚动条影响
  const viewportHeight = doc.clientHeight || window.innerHeight
  const maxScroll = Math.max(0, doc.scrollHeight - viewportHeight)

  let pct = 0
  if (maxScroll > 0) {
    // 容差 1px：滚到最底端时圈必须画满 100
    if (scrollTop >= maxScroll - 1) pct = 100
    else pct = Math.round(Math.min(1, Math.max(0, scrollTop / maxScroll)) * 100)
  }

  progress.value = pct
  visible.value = scrollTop > 400
}

function onScroll() {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    updateProgress()
  })
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
  document.getElementById('main')?.focus({ preventScroll: true })
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })

  // 内容高度变化（筛选、手风琴、灯箱等）而滚动位置不变时，进度也要重算
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => onScroll())
    resizeObserver.observe(document.documentElement)
  }

  updateProgress()
})

onUnmounted(() => {
  if (rafId) {
    cancelAnimationFrame(rafId)
    rafId = 0
  }
  resizeObserver?.disconnect()
  resizeObserver = null
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
})
</script>

<template>
  <button
    type="button"
    class="back-to-top"
    :class="{ 'is-visible': visible }"
    :data-progress="progress"
    :aria-hidden="visible ? undefined : 'true'"
    :tabindex="visible ? 0 : -1"
    :aria-label="title"
    :title="title"
    @click="scrollToTop"
  >
    <svg class="back-to-top__ring" viewBox="0 0 44 44" aria-hidden="true" focusable="false">
      <line class="back-to-top__tick" x1="22" y1="2.5" x2="22" y2="7" />
      <line class="back-to-top__tick" x1="39.5" y1="22" x2="35" y2="22" />
      <circle
        class="back-to-top__track"
        cx="22"
        cy="22"
        :r="RADIUS"
        fill="none"
        stroke-width="2"
      />
      <circle
        class="back-to-top__progress"
        cx="22"
        cy="22"
        :r="RADIUS"
        fill="none"
        stroke-width="2"
        :stroke-dasharray="CIRCUMFERENCE"
        :stroke-dashoffset="dashOffset"
        stroke-linecap="round"
        transform="rotate(-90 22 22)"
      />
    </svg>
    <ArrowUp class="back-to-top__arrow" :size="18" :stroke-width="1.85" aria-hidden="true" />
  </button>
</template>

<style scoped>
.back-to-top {
  position: fixed;
  right: var(--space-6);
  bottom: var(--space-12);
  z-index: 50;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 1px solid var(--color-border-strong);
  border-radius: 9999px;
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  box-shadow: var(--shadow-card);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(8px) scale(0.92);
  transition:
    opacity var(--transition-normal) var(--ease-out),
    transform var(--transition-normal) var(--ease-out),
    visibility var(--transition-normal) linear,
    color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.back-to-top.is-visible {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}

.back-to-top:hover {
  color: var(--color-accent);
  border-color: var(--color-accent);
}

.back-to-top:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.back-to-top__ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: visible;
}

.back-to-top__track {
  stroke: var(--color-border-strong);
  opacity: 0.7;
}

.back-to-top__tick {
  stroke: var(--color-text-muted);
  stroke-width: 1;
}

/* 实时进度：不使用 CSS 过渡，保证滚动时环形与 data-progress 同步 */
.back-to-top__progress {
  stroke: var(--color-accent);
}

.back-to-top__arrow {
  position: relative;
  z-index: 1;
  transition: transform var(--transition-fast) var(--ease-out);
}

.back-to-top:hover .back-to-top__arrow,
.back-to-top:focus-visible .back-to-top__arrow {
  transform: translateY(-2px);
}

@media (max-width: 640px) {
  .back-to-top {
    right: var(--space-4);
    bottom: var(--space-6);
    width: 2.5rem;
    height: 2.5rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .back-to-top,
  .back-to-top__arrow {
    transition: none;
  }

  .back-to-top,
  .back-to-top.is-visible {
    transform: none;
  }

  .back-to-top:hover .back-to-top__arrow,
  .back-to-top:focus-visible .back-to-top__arrow {
    transform: none;
  }
}
</style>
