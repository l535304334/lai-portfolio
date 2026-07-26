<script setup lang="ts">
import type { Metric } from '@/types/content'

defineProps<{
  metric: Metric
}>()
</script>

<template>
  <div class="metric-card">
    <span class="metric__value">{{ metric.value }}</span>
    <span class="metric__label metric-card__label">{{ metric.label }}</span>
  </div>
</template>

<style scoped>
/*
 * Dossier — MetricCard
 * 档案指标卡：surface + 发丝边 + tabular 数字。
 * 数字本身就是证据，不需要发光（指标条整体保持中性，
 * 页面的唯一 Amber 高亮数字位于 TL;DR 摘要，规则 3）。
 */
.metric-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-5);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.metric-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

/* 文字规格来自全局 .metric__value / .metric__label（global.css 指标原语），
 * 此处仅做卡片级尺寸放大与标签大写化 */
.metric-card .metric__value {
  font-size: var(--text-3xl);
}

.metric-card__label {
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
  font-size: var(--text-caption);
}

@media (max-width: 480px) {
  .metric-card .metric__value {
    font-size: var(--text-2xl);
  }
}

@media (prefers-reduced-motion: reduce) {
  .metric-card {
    transition: none;
  }

  .metric-card:hover {
    transform: none;
    box-shadow: none;
  }
}
</style>
