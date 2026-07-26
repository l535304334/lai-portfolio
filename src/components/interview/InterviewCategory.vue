<script setup lang="ts">
/**
 * InterviewCategory — 面试分类区块（Dossier v4）
 * 分类头 = 色点 + 项目名 eyebrow + 标题 + 题数，底部发丝线分隔（编辑级版面）。
 * 无玻璃底无发光；分类色只出现在色点（语义标识）。
 */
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
        v-for="(qa, i) in category.questions"
        :key="qa.question"
        :qa="qa"
        :anchor-id="`${category.slug}-q${i + 1}`"
      />
    </div>
  </section>
</template>

<style scoped>
.category {
  margin-bottom: var(--space-12);
  scroll-margin-top: calc(var(--nav-height) + var(--space-6));
}

.category:last-child {
  margin-bottom: 0;
}

/* Header — 排版层级 + 底部发丝线（无背景卡） */
.category__header {
  margin-bottom: var(--space-6);
  padding-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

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

/* 分类色点 — 8px 实色圆点（语义标识，无发光） */
.category__dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  flex-shrink: 0;
}

.category__dot--jiangnan-travel {
  background-color: var(--color-interview-jiangnan);
}

.category__dot--love-letter {
  background-color: var(--color-interview-love);
}

.category__dot--exam-system {
  background-color: var(--color-interview-exam);
}

.category__dot--general {
  background-color: var(--color-interview-general);
}

.category__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
}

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
