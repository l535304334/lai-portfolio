<script setup lang="ts">
/**
 * Skeleton — 骨架屏占位组件
 *
 * 来源：Portfolio Design Review Phase 9 — Interaction System
 * 规范：骨架块匹配页面真实布局 · shimmer 1.5s linear infinite · 最小 300ms
 *
 * 用法：<Skeleton variant="text" /> / <Skeleton variant="card" /> / <Skeleton variant="title" />
 */
interface Props {
  variant?: 'title' | 'text' | 'card' | 'circle' | 'rect'
  width?: string
  height?: string
  lines?: number
}

withDefaults(defineProps<Props>(), {
  variant: 'text',
  lines: 1,
})
</script>

<template>
  <div class="skeleton-wrap" :class="`skeleton--${variant}`">
    <template v-if="variant === 'text' && lines > 1">
      <div
        v-for="i in lines"
        :key="i"
        class="skeleton skeleton-line"
        :style="{ width: i === lines ? '70%' : '100%' }"
      />
    </template>
    <div
      v-else
      class="skeleton"
      :style="{ width: width, height: height }"
    />
  </div>
</template>

<style scoped>
.skeleton-wrap {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.skeleton {
  background-color: var(--color-surface);
  border-radius: var(--radius-xs);
  position: relative;
  overflow: hidden;
}

/* shimmer 扫光 — 从左到右扫过 */
@media (prefers-reduced-motion: no-preference) {
  .skeleton::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(
      90deg,
      transparent 0%,
      var(--color-border) 50%,
      transparent 100%
    );
    background-size: 200% 100%;
    animation: skeleton-shimmer 1.5s linear infinite;
  }
}

@keyframes skeleton-shimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

/* Variant 尺寸 */
.skeleton--title .skeleton {
  width: 60%;
  height: 28px;
  border-radius: var(--radius-sm);
}

.skeleton-line {
  width: 100%;
  height: 14px;
}

.skeleton--card .skeleton {
  width: 100%;
  height: 120px;
  border-radius: var(--radius-md);
}

.skeleton--circle .skeleton {
  width: 48px;
  height: 48px;
  border-radius: 50%;
}

.skeleton--rect .skeleton {
  width: 100%;
  height: 100%;
}
</style>
