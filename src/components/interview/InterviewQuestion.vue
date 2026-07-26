<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next'
import type { InterviewQAPair } from '@/types/interview'
import MarkdownContent from '@/components/project/MarkdownContent.vue'

defineProps<{
  qa: InterviewQAPair
}>()
</script>

<template>
  <details class="qa">
    <summary class="qa__summary">
      <ChevronRight class="qa__chevron" :size="18" :stroke-width="2" />
      <span class="qa__question">{{ qa.question }}</span>
    </summary>
    <div class="qa__body">
      <MarkdownContent :html="qa.html" />
    </div>
  </details>
</template>

<style scoped>
/* System as Artifact — InterviewQuestion (Glass/Glow 重构)
 * 深度来自 backdrop-blur + inset-bevel 斜切 + Amber glow 光晕层叠
 * hover 用 glow + translateY(-2px)，[open] 用 accent border + 持续 glow */
.qa {
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-md);
  overflow: hidden;
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast),
    box-shadow var(--transition-fast);
}

.qa:hover {
  border-color: var(--color-border-strong);
  transform: translateY(-2px);
  box-shadow: var(--inset-bevel), var(--shadow-lg), 0 0 var(--glow-spread) var(--glow-accent);
}

/* [open] 状态用 accent 语义化区分，并取消 hover 漂浮保持视觉稳定
 * 持续 Amber glow 标记展开态 */
.qa[open] {
  border-color: var(--color-accent);
  transform: none;
  box-shadow: var(--inset-bevel), var(--shadow-md), 0 0 24px var(--glow-accent);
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
  transition: transform var(--transition-fast) var(--ease-out),
    filter var(--transition-fast) var(--ease-out);
}

/* [open] 时 chevron 旋转 + 微光晕，呼应卡片持续 glow */
.qa[open] .qa__chevron {
  transform: rotate(90deg);
  filter: drop-shadow(0 0 4px var(--glow-accent));
}

.qa__question {
  font-size: var(--text-base);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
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

/* ===== v7: 面试答案结构化标签（考察点/回答思路/关键词） ===== */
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

/* 考察点段落 — 玻璃 callout 效果（p 含 strong 且有后续文本） */
.qa__body :deep(.markdown p:has(> strong:first-child)) {
  padding: var(--space-2) var(--space-3);
  background-color: var(--glass-bg);
  border: 1px solid var(--glass-border);
  border-left: 2px solid var(--color-accent);
  border-radius: var(--radius-sm);
  box-shadow: var(--inset-bevel);
}

/* 回答思路 — 有序列表自定义标记 */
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
  top: 0;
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
  box-shadow: 0 0 6px var(--glow-accent);
}

/* 关键词段落 — 末尾段落添加 chip 氛围底色 */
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
    box-shadow: var(--inset-bevel), var(--shadow-md);
  }

  /* 保留 [open] 语义 border，移除持续 glow 光晕 */
  .qa[open] {
    box-shadow: var(--inset-bevel), var(--shadow-md);
  }

  .qa[open] .qa__chevron {
    filter: none;
  }
}
</style>
