<script setup lang="ts">
/**
 * RetrospectiveSection — 项目复盘三栏（Dossier v4）
 *
 * 结构化复盘数据（frontmatter.retrospective）渲染为三栏对比卡片：
 * - 做得好的（done）→ success（绿 ✓）
 * - 可以改进的（improve）→ warning（琥珀 △）
 * - 学到的（learned）→ info（蓝 →）
 *
 * 设计语言：surface 发丝卡 + 语义色上边线 + mono 标记；
 * 语义色只出现在色点/标记/上边线，不做卡片底色（克制）。
 */
import { useScrollReveal } from '@/composables/useScrollReveal'
import type { Retrospective } from '@/types/project'

defineProps<{
  retrospective: Retrospective
}>()

const { target: retroHeader } = useScrollReveal()
const { target: retroColumns } = useScrollReveal()

interface ColumnConfig {
  key: 'done' | 'improve' | 'learned'
  label: string
  eyebrow: string
  marker: string
  semanticVar: string
}

const columns: ColumnConfig[] = [
  { key: 'done', label: '做得好的', eyebrow: '// 做得好', marker: '✓', semanticVar: 'var(--color-success)' },
  { key: 'improve', label: '可以改进的', eyebrow: '// 可改进', marker: '△', semanticVar: 'var(--color-warning)' },
  { key: 'learned', label: '学到的', eyebrow: '// 学到了', marker: '→', semanticVar: 'var(--color-info)' },
]
</script>

<template>
  <section class="retro-section">
    <header ref="retroHeader" class="retro-section__header" data-reveal-direction="up">
      <span class="retro-section__eyebrow mono">// 项目复盘</span>
      <h2 class="retro-section__title">复盘</h2>
      <p class="retro-section__hint">
        诚实地拆解：哪些决策经住了检验，哪些留下了遗憾，哪些沉淀为经验。
      </p>
    </header>

    <div
      ref="retroColumns"
      class="retro-section__grid"
      data-stagger-group
    >
      <article
        v-for="(col, ci) in columns"
        :key="col.key"
        class="retro-column"
        :style="{ '--semantic-color': col.semanticVar }"
        :data-stagger-index="ci"
      >
        <header class="retro-column__header">
          <span class="retro-column__dot" aria-hidden="true" />
          <span class="retro-column__eyebrow mono">{{ col.eyebrow }}</span>
          <h3 class="retro-column__label">{{ col.label }}</h3>
        </header>

        <ul class="retro-column__list">
          <li
            v-for="(item, ii) in retrospective[col.key]"
            :key="ii"
            class="retro-column__item"
          >
            <span class="retro-column__marker mono" aria-hidden="true">{{ col.marker }}</span>
            <span class="retro-column__text">{{ item }}</span>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
.retro-section {
  margin-top: var(--space-20);
  padding-top: var(--space-12);
  border-top: 1px solid var(--color-border);
}

.retro-section__header {
  margin-bottom: var(--space-8);
}

.retro-section__eyebrow {
  display: block;
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
}

.retro-section__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-2);
}

.retro-section__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-body);
}

.retro-section__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

/* 复盘栏卡 — surface + 发丝边 + 语义色上边线（2px 实色，替代 v7 微光） */
.retro-column {
  padding: var(--space-5);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-top: 2px solid var(--semantic-color);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.retro-column:hover {
  border-left-color: var(--color-border-strong);
  border-right-color: var(--color-border-strong);
  border-bottom-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.retro-column__header {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.retro-column__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background-color: var(--semantic-color);
  flex-shrink: 0;
  align-self: center;
}

.retro-column__eyebrow {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
}

.retro-column__label {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin: 0;
  margin-left: auto;
}

.retro-column__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.retro-column__item {
  display: flex;
  gap: var(--space-3);
  align-items: baseline;
}

.retro-column__marker {
  flex-shrink: 0;
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--semantic-color);
  line-height: var(--leading-normal);
}

.retro-column__text {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

@media (min-width: 768px) {
  .retro-section__grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .retro-column {
    transition: none;
  }

  .retro-column:hover {
    transform: none;
    box-shadow: none;
  }
}
</style>
