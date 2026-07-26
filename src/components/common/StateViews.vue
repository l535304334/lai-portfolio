<script setup lang="ts">
/**
 * StateViews — Loading / Error / Empty 三态组件
 *
 * 来源：Portfolio Design Review Phase 9 — 三态完整性
 * 规范：Loading 用 Skeleton（非 spinner）· Error 有重试操作 · Empty 有引导 CTA
 */
import { RefreshCw, Search, AlertCircle } from 'lucide-vue-next'
import Skeleton from './Skeleton.vue'

interface Props {
  state: 'loading' | 'error' | 'empty'
  /** Error 态：错误信息 */
  errorMessage?: string
  /** Empty 态：引导文案 */
  emptyMessage?: string
  /** Empty 态：CTA 按钮文字 */
  emptyCta?: string
  /** 骨架屏行数（loading 态） */
  lines?: number
}

withDefaults(defineProps<Props>(), {
  errorMessage: '加载失败',
  emptyMessage: '暂无内容',
  emptyCta: '',
  lines: 3,
})

const emit = defineEmits<{
  retry: []
  cta: []
}>()
</script>

<template>
  <!-- Loading 态 — 骨架屏 -->
  <div v-if="state === 'loading'" class="state state--loading" role="status" aria-live="polite">
    <div class="state__skeleton">
      <Skeleton variant="title" />
      <Skeleton variant="text" :lines="lines" />
    </div>
    <span class="state__hint mono">加载中...</span>
  </div>

  <!-- Error 态 — 错误图标 + 重试 -->
  <div v-else-if="state === 'error'" class="state state--error" role="alert">
    <AlertCircle :size="40" :stroke-width="1.5" class="state__icon" aria-hidden="true" />
    <p class="state__title">{{ errorMessage }}</p>
    <button type="button" class="state__retry" @click="emit('retry')">
      <RefreshCw :size="14" :stroke-width="2" aria-hidden="true" />
      重试
    </button>
  </div>

  <!-- Empty 态 — 空状态 + 引导 -->
  <div v-else-if="state === 'empty'" class="state state--empty">
    <Search :size="40" :stroke-width="1.5" class="state__icon" aria-hidden="true" />
    <p class="state__title">{{ emptyMessage }}</p>
    <button v-if="emptyCta" type="button" class="state__cta" @click="emit('cta')">
      {{ emptyCta }}
    </button>
  </div>
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-12) var(--space-6);
  text-align: center;
}

/* Loading 骨架屏 */
.state--loading {
  align-items: stretch;
  gap: var(--space-3);
}

.state__skeleton {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: 100%;
  max-width: 480px;
}

.state__hint {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  text-align: center;
  letter-spacing: var(--tracking-mono);
}

/* Error / Empty 共用 */
.state__icon {
  color: var(--color-text-muted);
  opacity: 0.5;
}

.state__title {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin: 0;
}

/* Error 重试按钮 — Ink 主按钮语言（v4：Amber 不做按钮填充） */
.state__retry {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-on-ink);
  background-color: var(--color-ink);
  border: 1px solid var(--color-ink);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition:
    background-color var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.state__retry:hover {
  background-color: var(--color-ink-hover);
  transform: translateY(-1px);
}

.state__retry:active {
  transform: translateY(0);
}

/* Empty CTA — 次要按钮 */
.state__cta {
  display: inline-flex;
  align-items: center;
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  background-color: transparent;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    color var(--transition-fast) var(--ease-in-out);
}

.state__cta:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

@media (prefers-reduced-motion: reduce) {
  .state__retry,
  .state__cta {
    transition: none;
    transform: none;
  }
}
</style>
