<script setup lang="ts">
/**
 * RetrospectiveSection — 项目复盘三栏（v7 新增）
 *
 * 结构化复盘数据（frontmatter.retrospective）渲染为三栏对比卡片：
 * - 做得好的（done）→ success 语义色（绿）
 * - 可以改进的（improve）→ warning 语义色（琥珀）
 * - 学到的（learned）→ info 语义色（蓝）
 *
 * 设计语言：
 * - 玻璃拟态 + inset-bevel 斜切（与 DecisionSection / InterviewQuestion 一致）
 * - 语义色仅用于标题色点 + 上边框微光，不用于卡片整体底色（克制）
 * - 列表标记：done 用 ✓、improve 用 △、learned 用 →（mono 字体语义标记）
 * - 响应式：桌面 3 列，≤768px 2 列（学到的换行），≤640px 1 列堆叠
 * - 双模式：light/dark 通过 CSS 变量自动适配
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
  semanticGlow: string
}

const columns: ColumnConfig[] = [
  {
    key: 'done',
    label: '做得好的',
    eyebrow: '// 做得好',
    marker: '✓',
    semanticVar: 'var(--color-success)',
    semanticGlow: 'rgba(5, 150, 105, 0.20)',
  },
  {
    key: 'improve',
    label: '可以改进的',
    eyebrow: '// 可改进',
    marker: '△',
    semanticVar: 'var(--color-warning)',
    semanticGlow: 'rgba(217, 119, 6, 0.20)',
  },
  {
    key: 'learned',
    label: '学到的',
    eyebrow: '// 学到了',
    marker: '→',
    semanticVar: 'var(--color-info)',
    semanticGlow: 'rgba(37, 99, 235, 0.20)',
  },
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
        :class="`retro-column--${col.key}`"
        :data-stagger-index="ci"
      >
        <header class="retro-column__header">
          <span class="retro-column__dot" :style="{ '--semantic-color': col.semanticVar }" />
          <span class="retro-column__eyebrow mono">{{ col.eyebrow }}</span>
          <h3 class="retro-column__label">{{ col.label }}</h3>
        </header>

        <ul class="retro-column__list">
          <li
            v-for="(item, ii) in retrospective[col.key]"
            :key="ii"
            class="retro-column__item"
          >
            <span class="retro-column__marker mono" :style="{ '--semantic-color': col.semanticVar }">{{ col.marker }}</span>
            <span class="retro-column__text">{{ item }}</span>
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>

<style scoped>
/*
 * System as Artifact — RetrospectiveSection (v7)
 * 三栏复盘：玻璃卡片 + 语义色色点 + mono 标记
 * 深度来自 backdrop-blur + inset-bevel + 语义色微光上边框
 */
.retro-section {
  margin-top: var(--space-20);
  padding-top: var(--space-12);
  border-top: 1px solid var(--color-border);
}

/* --- Section Header --- */
.retro-section__header {
  position: relative;
  margin-bottom: var(--space-10);
  padding-left: var(--space-4);
}

.retro-section__header::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.25rem;
  width: 3px;
  height: 24px;
  background: var(--color-accent);
}

.retro-section__eyebrow {
  display: block;
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-3);
}

.retro-section__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-3);
}

.retro-section__hint {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* --- 3-Column Grid --- */
.retro-section__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-5);
}

/* --- Column Card --- */
.retro-column {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: var(--space-5);
  background-color: var(--glass-bg);
  backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  -webkit-backdrop-filter: blur(var(--glass-blur)) saturate(180%);
  border: 1px solid var(--glass-border);
  border-top: 2px solid var(--semantic-color, var(--color-border));
  border-radius: var(--radius-md);
  box-shadow: var(--inset-bevel), var(--shadow-md);
  transition:
    transform var(--transition-fast) var(--ease-out),
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.retro-column:hover {
  transform: translateY(-2px);
  border-color: var(--color-border-strong);
  box-shadow: var(--inset-bevel), var(--shadow-lg), 0 0 var(--glow-spread) var(--semantic-glow, var(--glow-accent));
}

/* 语义色上边框微光（持续，非 hover） */
.retro-column--done {
  --semantic-color: var(--color-success);
  --semantic-glow: rgba(5, 150, 105, 0.20);
}

.retro-column--improve {
  --semantic-color: var(--color-warning);
  --semantic-glow: rgba(217, 119, 6, 0.20);
}

.retro-column--learned {
  --semantic-color: var(--color-info);
  --semantic-glow: rgba(37, 99, 235, 0.20);
}

/* --- Column Header --- */
.retro-column__header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
  flex-wrap: wrap;
}

.retro-column__dot {
  width: 8px;
  height: 8px;
  border-radius: var(--radius-pill);
  background: var(--semantic-color);
  box-shadow: 0 0 8px var(--semantic-color);
  flex-shrink: 0;
}

.retro-column__eyebrow {
  font-size: var(--text-caption);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
}

.retro-column__label {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-left: auto;
}

/* --- List --- */
.retro-column__list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  flex: 1;
}

.retro-column__item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

.retro-column__marker {
  flex-shrink: 0;
  margin-top: 1px;
  font-size: var(--text-sm);
  color: var(--semantic-color);
  font-weight: var(--font-weight-semibold);
  min-width: 1.25em;
  text-align: center;
}

.retro-column__text {
  flex: 1;
}

/* --- Responsive --- */
@media (min-width: 768px) {
  .retro-section__title {
    font-size: var(--text-3xl);
    letter-spacing: var(--tracking-display);
    line-height: var(--leading-heading);
  }
}

@media (max-width: 768px) {
  .retro-section__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  /* 学到的列在 2 列布局时占满整行 */
  .retro-column--learned {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .retro-section__grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .retro-column--learned {
    grid-column: auto;
  }
}

/* 无障碍：降低动效偏好下禁用 transform/y 轴位移与 glow 过渡 */
@media (prefers-reduced-motion: reduce) {
  .retro-column {
    transition: none;
  }

  .retro-column:hover {
    transform: none;
    box-shadow: var(--inset-bevel), var(--shadow-md);
  }
}
</style>
