<script setup lang="ts">
/**
 * DecisionSection — 技术决策展示（Dossier v4）
 *
 * 双模式（渐进迁移契约保留）：
 * - decision.decisions?.length 存在 → 结构化方案对比卡片
 * - 否则 → fallback 到 MarkdownContent（decisions/*.md 渲染，向后兼容）
 *
 * 设计语言：方案卡并排对比，chosen = accent 左边线 + 「已选」徽标；
 * 无玻璃无发光，pros/cons 用语义标记（+ / −）。
 */
import { useScrollReveal } from '@/composables/useScrollReveal'
import type { DecisionContent } from '@/types/decision'
import MarkdownContent from './MarkdownContent.vue'

defineProps<{
  decision: DecisionContent
}>()

const { target: decisionHeader } = useScrollReveal()
const { target: decisionItems } = useScrollReveal()
</script>

<template>
  <section class="decision-section">
    <header ref="decisionHeader" class="decision-section__header" data-reveal-direction="up">
      <span class="decision-section__eyebrow mono">// 关键决策</span>
      <h2 class="decision-section__title">技术决策</h2>
      <p class="decision-section__hint">
        关注"为什么这样做而不那样做"。
      </p>
    </header>

    <!-- 结构化方案对比卡片（优先） -->
    <div
      v-if="decision.decisions?.length"
      ref="decisionItems"
      class="decision-section__items"
      data-stagger-group
    >
      <article
        v-for="(item, i) in decision.decisions"
        :key="item.title"
        class="decision-item"
        :data-stagger-index="i"
      >
        <h3 class="decision-item__title">{{ item.title }}</h3>
        <p v-if="item.context" class="decision-item__context">{{ item.context }}</p>

        <dl class="decision-item__options">
          <div
            v-for="opt in item.options"
            :key="opt.name"
            class="decision-option"
            :class="{ 'decision-option--chosen': opt.chosen }"
          >
            <dt class="decision-option__name">
              <span>{{ opt.name }}</span>
              <span v-if="opt.chosen" class="decision-option__badge mono">已选</span>
            </dt>
            <dd class="decision-option__body">
              <p class="decision-option__description">{{ opt.description }}</p>

              <ul v-if="opt.pros?.length" class="decision-option__list decision-option__list--pros">
                <li v-for="(p, pi) in opt.pros" :key="pi">{{ p }}</li>
              </ul>
              <ul v-if="opt.cons?.length" class="decision-option__list decision-option__list--cons">
                <li v-for="(c, ci) in opt.cons" :key="ci">{{ c }}</li>
              </ul>
            </dd>
          </div>
        </dl>

        <p v-if="item.reasoning" class="decision-item__reasoning">
          <span class="decision-item__reasoning-label mono">// 理由</span>
          <span class="decision-item__reasoning-text">{{ item.reasoning }}</span>
        </p>
      </article>
    </div>

    <!-- fallback 到 Markdown 渲染（无 decisions 字段时） -->
    <MarkdownContent v-else :html="decision.html" />
  </section>
</template>

<style scoped>
.decision-section {
  margin-top: var(--space-20);
  padding-top: var(--space-12);
  border-top: 1px solid var(--color-border);
}

.decision-section__header {
  margin-bottom: var(--space-8);
}

.decision-section__eyebrow {
  display: block;
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
}

.decision-section__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-2);
}

.decision-section__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-body);
}

.decision-section__items {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  /* 大内容块用松散步进 */
  --stagger-step: var(--stagger-step-loose);
}

/* 决策卡 — surface 发丝卡 */
.decision-item {
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.decision-item__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-2);
}

.decision-item__context {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-5);
}

/* 方案对比 — 桌面 2 列并排 */
.decision-item__options {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
  margin: 0 0 var(--space-5);
}

@media (min-width: 640px) {
  .decision-item__options {
    grid-template-columns: repeat(2, 1fr);
  }
}

/* 方案卡 — elevated 层；未选中方案降一档存在感 */
.decision-option {
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--space-5);
  background-color: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

/* chosen — accent 左边线 + 徽标（语义强调，非发光） */
.decision-option--chosen {
  border-left: 3px solid var(--color-accent-mark);
}

.decision-option__name {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--space-2);
}

.decision-option__badge {
  font-size: var(--text-xs);
  color: var(--color-accent);
  background-color: var(--color-accent-light);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-xs);
  padding: 1px var(--space-2);
  letter-spacing: var(--tracking-micro);
  line-height: 1.5;
}

.decision-option__body {
  margin: 0;
}

.decision-option__description {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-3);
}

/* pros/cons — 语义标记列表（+ 绿 / − 红），不整卡染色 */
.decision-option__list {
  list-style: none;
  padding: 0;
  margin: 0 0 var(--space-2);
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.decision-option__list li {
  position: relative;
  padding-left: var(--space-5);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

.decision-option__list li::before {
  position: absolute;
  left: 0;
  font-family: var(--font-mono);
  font-weight: var(--font-weight-medium);
}

.decision-option__list--pros li::before {
  content: '+';
  color: var(--color-success);
}

.decision-option__list--cons li::before {
  content: '−';
  color: var(--color-error);
}

/* 理由 — 发丝上边线收尾（本卡结论） */
.decision-item__reasoning {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
  margin: 0;
}

.decision-item__reasoning-label {
  font-size: var(--text-xs);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
}

.decision-item__reasoning-text {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}
</style>
