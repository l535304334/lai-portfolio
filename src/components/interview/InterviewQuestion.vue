<script setup lang="ts">
/**
 * InterviewQuestion — 问答卡（Dossier v4）
 * 原生 <details> 折叠；surface 发丝卡；[open] 用 accent 边语义标记（无发光）。
 * 答案内的结构化标签（考察点/回答思路/关键词）用发丝 callout + mono 编号表达。
 */
import { ChevronRight } from 'lucide-vue-next'
import type { InterviewQAPair } from '@/types/interview'
import MarkdownContent from '@/components/project/MarkdownContent.vue'

defineProps<{
  qa: InterviewQAPair
  /** v4.1: 每题锚点 id（`{分类slug}-q{n}`），供直达链接与 hash 深链定位 */
  anchorId?: string
}>()
</script>

<template>
  <details :id="anchorId" class="qa">
    <summary class="qa__summary">
      <ChevronRight class="qa__chevron" :size="18" :stroke-width="2" />
      <span class="qa__question">{{ qa.question }}</span>
      <a
        v-if="anchorId"
        :href="`#${anchorId}`"
        class="qa__anchor mono"
        aria-label="本题直达链接"
        @click.stop
      >#</a>
    </summary>
    <div class="qa__body">
      <MarkdownContent :html="qa.html" />
    </div>
  </details>
</template>

<style scoped>
.qa {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  /* hash 深链定位时避开 sticky 主导航 + 分类导航 */
  scroll-margin-top: calc(var(--nav-height) + var(--space-16));
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.qa:hover {
  border-color: var(--color-border-strong);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

/* [open] — accent 左边线语义标记展开态（inset 阴影实现，避免边框增宽引起 2px 位移）
 * 取消 hover 漂浮保持稳定 */
.qa[open] {
  transform: none;
  box-shadow: inset 3px 0 0 var(--color-accent-mark);
}

.qa__summary {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  cursor: pointer;
  list-style: none;
  user-select: none;
}

.qa__summary::-webkit-details-marker {
  display: none;
}

.qa__chevron {
  flex-shrink: 0;
  margin-top: 2px;
  color: var(--color-accent);
  transition: transform var(--transition-fast) var(--ease-out);
}

.qa[open] .qa__chevron {
  transform: rotate(90deg);
}

.qa__question {
  font-size: var(--text-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  flex: 1;
}

/* 直达锚点 — 常显低存在感（移动端无 hover），hover/focus 提升 */
.qa__anchor {
  flex-shrink: 0;
  align-self: baseline;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  opacity: 0.45;
  padding: 0 var(--space-1);
  transition:
    opacity var(--transition-fast),
    color var(--transition-fast);
}

.qa__anchor:hover,
.qa__anchor:focus-visible {
  opacity: 1;
  color: var(--color-accent);
}

.qa__body {
  padding: 0 var(--space-5) var(--space-5);
  border-top: 1px solid var(--color-border);
  margin-top: 0;
  letter-spacing: var(--tracking-body);
}

.qa__body :deep(.markdown) {
  padding-top: var(--space-4);
}

.qa__body :deep(.markdown p:first-child) {
  margin-top: 0;
}

.qa__body :deep(.markdown h2:first-child) {
  margin-top: 0;
}

/* ===== 面试答案结构化标签（考察点/回答思路/关键词） ===== */
/* 所有 p > strong:first-child 渲染为 accent 色小标签 */
.qa__body :deep(.markdown p > strong:first-child) {
  display: inline-block;
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  margin-right: var(--space-2);
  margin-bottom: var(--space-1);
}

/* 考察点段落 — 发丝 callout（elevated 底 + accent 左边线） */
.qa__body :deep(.markdown p:has(> strong:first-child)) {
  padding: var(--space-2) var(--space-3);
  background-color: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-accent-mark);
  border-radius: var(--radius-sm);
}

/* 回答思路 — 有序列表 mono 编号 */
.qa__body :deep(.markdown ol) {
  counter-reset: answer-step;
  padding-left: 0;
  list-style: none;
  margin: var(--space-3) 0;
}

.qa__body :deep(.markdown ol > li) {
  position: relative;
  padding-left: var(--space-8);
  margin-bottom: var(--space-3);
  counter-increment: answer-step;
}

.qa__body :deep(.markdown ol > li)::before {
  content: counter(answer-step);
  position: absolute;
  left: 0;
  top: 0.2em;
  width: var(--space-5);
  height: var(--space-5);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  background: var(--color-accent-light);
  border-radius: var(--radius-xs);
}

/* 关键词段落 — 末尾段落转 info 语义 */
.qa__body :deep(.markdown p:last-of-type:has(> strong:first-child)) {
  border-left-color: var(--color-info);
}

.qa__body :deep(.markdown p:last-of-type:has(> strong:first-child) > strong:first-child) {
  color: var(--color-info);
}

@media (prefers-reduced-motion: reduce) {
  .qa,
  .qa__chevron {
    transition: none;
  }

  .qa:hover {
    transform: none;
    box-shadow: none;
  }
}
</style>
