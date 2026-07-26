<script setup lang="ts">
import type { InterviewCategory } from '@/types/interview'
import InterviewQuestion from './InterviewQuestion.vue'

defineProps<{
  category: InterviewCategory
}>()
</script>

<template>
  <section
    :id="category.slug"
    class="category"
    :aria-label="`${category.project} · ${category.title}`"
  >
    <header class="category__header">
      <!-- Phase 6: 分类色点 + 文字双重标识（方案 B — 按项目维度分配色）
           权威来源：CREATIVE_DIRECTION §7.7 / 用户决策方案 B
           - 色点：视觉焦点，按 category.slug 映射 4 个项目色
           - 文字：辅助标签，eyebrow 颜色降级到 text-muted 让色点成为视觉重心
           - aria-hidden：色点为装饰性，屏幕阅读器仅朗读文字标签 -->
      <span class="category__eyebrow mono">
        <span
          class="category__dot"
          :class="`category__dot--${category.slug}`"
          aria-hidden="true"
        ></span>
        {{ category.project }}
      </span>
      <h2 class="category__title">{{ category.title }}</h2>
      <span class="category__count mono">{{ category.questions.length }} 题</span>
    </header>
    <div class="category__list">
      <InterviewQuestion
        v-for="qa in category.questions"
        :key="qa.question"
        :qa="qa"
      />
    </div>
  </section>
</template>

<style scoped>
/* System as Artifact — InterviewCategory (Glass/Glow 重构)
 * header 改为玻璃拟态底 + 分类色点发光 + 标题 Amber glow
 * 保留 border-bottom 杂志风版面节奏 */
.category {
  margin-bottom: var(--space-12);
  scroll-margin-top: calc(var(--nav-height) + var(--space-6));
}

.category:last-child {
  margin-bottom: 0;
}

/* Header — 玻璃拟态底 + 保留 border-bottom 编辑级分隔 */
.category__header {
  margin-bottom: var(--space-6);
  padding: var(--space-4) var(--space-5);
  padding-bottom: var(--space-4);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-bottom: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-sm);
}

/* Eyebrow — mono + 大写字距，Kimi 风格
 * 颜色降级到 text-muted，让色点成为视觉重心（方案 B） */
.category__eyebrow {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
}

/* 分类色点 — 8px 圆点 + radius-pill，双重标识 a11y
 * 4 个项目色映射到对应 token（tokens.css 中已定义 light + dark）
 * box-shadow glow 让色点发光（currentColor 取自 background-color） */
.category__dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  flex-shrink: 0;
  box-shadow: 0 0 8px currentColor;
}

.category__dot--jiangnan-travel {
  background-color: var(--color-interview-jiangnan);
  color: var(--color-interview-jiangnan);
}

.category__dot--love-letter {
  background-color: var(--color-interview-love);
  color: var(--color-interview-love);
}

.category__dot--exam-system {
  background-color: var(--color-interview-exam);
  color: var(--color-interview-exam);
}

.category__dot--general {
  background-color: var(--color-interview-general);
  color: var(--color-interview-general);
}

/* Title — Amber glow 发光，建立品牌色记忆 */
.category__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  text-shadow: 0 0 16px var(--glow-accent);
}

/* Count — mono label，与 eyebrow 同语言 */
.category__count {
  display: inline-block;
  margin-top: var(--space-2);
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.category__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

@media (min-width: 768px) {
  .category__title {
    font-size: var(--text-2xl);
  }
}
</style>
