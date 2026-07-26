<script setup lang="ts">
import type { Metric } from '@/types/content'

defineProps<{
  metric: Metric
}>()
</script>

<template>
  <div class="metric-card">
    <span class="metric-card__value mono">{{ metric.value }}</span>
    <span class="metric-card__label">{{ metric.label }}</span>
  </div>
</template>

<style scoped>
/*
 * System as Artifact — MetricCard (Glass/Glow 重构)
 * 深度来自 backdrop-blur + inset-bevel 斜切 + Amber glow 光晕层叠
 * 关键数字 text-shadow 发光（Apple/Nothing/Supabase 丰富视觉路线）
 */
.metric-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-md);
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.metric-card:hover {
  transform: translateY(-3px);
  border-color: var(--color-border-strong);
  box-shadow: var(--inset-bevel), var(--shadow-lg), 0 0 var(--glow-spread) var(--glow-accent);
}

.metric-card__value {
  font-size: var(--text-4xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: var(--leading-hero);
  letter-spacing: var(--tracking-display);
  /* Amber glow 让数字发光（Apple/Supabase 标志性深度） */
  text-shadow: 0 0 20px var(--glow-accent);
}

.metric-card__label {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
}

@media (max-width: 480px) {
  .metric-card__value {
    font-size: var(--text-3xl);
  }
}

/* 无障碍：降低动效偏好下禁用 transform/y 轴位移与 glow 过渡
 * 保留基础玻璃阴影，移除 hover 触发的 glow 光晕 */
@media (prefers-reduced-motion: reduce) {
  .metric-card {
    transition: none;
  }

  .metric-card:hover {
    transform: none;
    box-shadow: var(--inset-bevel), var(--shadow-md);
  }
}
</style>
