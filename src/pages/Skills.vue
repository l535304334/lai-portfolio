<script setup lang="ts">
import { computed, type Component } from 'vue'
import { Server, Layout, Smartphone, Terminal, Sparkle, Workflow } from 'lucide-vue-next'
import { skills } from 'virtual:skills-content'
import { projectSummaries } from 'virtual:content'
import { useScrollReveal } from '@/composables/useScrollReveal'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import type { SkillCategory } from '@/types/skills'

// v4 证据链：slug → 项目标题映射（能力主张跳转到项目证据）
const projectTitleMap = new Map(projectSummaries.map((p) => [p.slug, p.title]))

function proofChips(category: SkillCategory): Array<{ slug: string; title: string }> {
  return (category.proof ?? [])
    .map((slug) => ({ slug, title: projectTitleMap.get(slug) ?? slug }))
    .filter((c) => c.title)
}

const iconMap: Record<string, Component> = {
  server: Server,
  layout: Layout,
  smartphone: Smartphone,
  terminal: Terminal,
  sparkle: Sparkle,
  workflow: Workflow,
}

// Phase 5: 能力等级词汇 — 谦虚表达（禁用精通/熟练/入门）
const priorityLabel: Record<string, string> = {
  high: '主力使用',
  medium: '项目实战',
  low: '学习中',
}

function parseChips(items: string): string[] {
  return items.split(' · ').map((s) => s.trim()).filter(Boolean)
}

const largeCategories = computed(
  () => skills?.categories?.filter((c: SkillCategory) => c.priority === 'high') ?? [],
)
const smallCategories = computed(
  () => skills?.categories?.filter((c: SkillCategory) => c.priority === 'medium') ?? [],
)
const wideCategories = computed(
  () => skills?.categories?.filter((c: SkillCategory) => c.priority === 'low') ?? [],
)

// 结构化学习路线 — 存在 frontmatter.learningPath 时启用卡片布局，否则 fallback 到 Markdown
const learningStages = computed(() => skills?.learningPath ?? [])
const focusItems = computed(() => skills?.currentFocus ?? [])
const hasLearningPath = computed(() => learningStages.value.length > 0)
const hasCurrentFocus = computed(() => focusItems.value.length > 0)
// 仅在结构化模式下显示当前学习 section，避免与 fallback Markdown 内容重复
const showCurrentFocus = computed(() => hasLearningPath.value && hasCurrentFocus.value)
// 最后一个阶段标记为"现在"，用 amber accent 强调当前状态
const currentStageIndex = computed(() => {
  const len = learningStages.value.length
  return len > 0 ? len - 1 : -1
})

const { target: skillsHeader } = useScrollReveal()
const { target: largeGrid } = useScrollReveal()
const { target: smallGrid } = useScrollReveal()
const { target: wideGrid } = useScrollReveal()
const { target: skillsLearningPath } = useScrollReveal()
const { target: skillsCurrentFocus } = useScrollReveal()
</script>

<template>
  <div v-if="skills" class="page">
    <div class="container container--narrow">
      <header ref="skillsHeader" class="page__header" data-reveal-direction="up">
        <p class="page__eyebrow mono">// 能力矩阵</p>
        <h1 class="page__title">{{ skills.title }}</h1>
        <p v-if="skills.subtitle" class="page__subtitle">{{ skills.subtitle }}</p>
      </header>

      <section v-if="skills.categories?.length" class="skills__categories" aria-label="技术栈分类">
        <div class="skills__section-head">
          <p class="skills__section-label mono">// 能力深度</p>
          <h2 class="skills__section-title">技术栈深度</h2>
          <div class="skills__legend">
            <span class="skills__legend-item">
              <span class="skills__legend-dot skills__legend-dot--high"></span>
              主力使用
            </span>
            <span class="skills__legend-item">
              <span class="skills__legend-dot skills__legend-dot--medium"></span>
              项目实战
            </span>
            <span class="skills__legend-item">
              <span class="skills__legend-dot skills__legend-dot--low"></span>
              学习中
            </span>
          </div>
        </div>

        <div ref="largeGrid" class="skills__grid skills__large-grid" data-stagger-group>
          <article
            v-for="(category, i) in largeCategories"
            :key="category.name"
            class="skills__category skills__category--large"
            :class="[`skills__category--${category.colorTier ?? 'amber'}`]"
            :data-stagger-index="i"
          >
            <div class="skills__category-header">
              <component
                v-if="category.icon && iconMap[category.icon]"
                :is="iconMap[category.icon]"
                :size="22"
                :stroke-width="1.75"
                class="skills__category-icon"
                aria-hidden="true"
              />
              <h3 class="skills__category-name mono">{{ category.name }}</h3>
              <span class="skills__level" :class="`skills__level--${category.priority ?? 'medium'}`">
                {{ priorityLabel[category.priority ?? 'medium'] }}
              </span>
            </div>
            <ul class="skills__chips">
              <li v-for="chip in parseChips(category.items)" :key="chip" class="skills__chip mono">
                {{ chip }}
              </li>
            </ul>
            <div v-if="proofChips(category).length" class="skills__proof">
              <span class="skills__proof-label mono">证据</span>
              <RouterLink
                v-for="p in proofChips(category)"
                :key="p.slug"
                :to="`/projects/${p.slug}`"
                class="evidence"
              >{{ p.title }}</RouterLink>
            </div>
          </article>
        </div>

        <div ref="smallGrid" class="skills__grid skills__small-grid" data-stagger-group>
          <article
            v-for="(category, i) in smallCategories"
            :key="category.name"
            class="skills__category skills__category--medium"
            :class="[`skills__category--${category.colorTier ?? 'amber'}`]"
            :data-stagger-index="i"
          >
            <div class="skills__category-header">
              <component
                v-if="category.icon && iconMap[category.icon]"
                :is="iconMap[category.icon]"
                :size="18"
                :stroke-width="1.75"
                class="skills__category-icon"
                aria-hidden="true"
              />
              <h3 class="skills__category-name mono">{{ category.name }}</h3>
              <span class="skills__level" :class="`skills__level--${category.priority ?? 'medium'}`">
                {{ priorityLabel[category.priority ?? 'medium'] }}
              </span>
            </div>
            <ul class="skills__chips">
              <li v-for="chip in parseChips(category.items)" :key="chip" class="skills__chip mono">
                {{ chip }}
              </li>
            </ul>
            <div v-if="proofChips(category).length" class="skills__proof">
              <span class="skills__proof-label mono">证据</span>
              <RouterLink
                v-for="p in proofChips(category)"
                :key="p.slug"
                :to="`/projects/${p.slug}`"
                class="evidence"
              >{{ p.title }}</RouterLink>
            </div>
          </article>
        </div>

        <div ref="wideGrid" class="skills__grid skills__wide-grid" data-stagger-group>
          <article
            v-for="(category, i) in wideCategories"
            :key="category.name"
            class="skills__category skills__category--wide"
            :class="[`skills__category--${category.colorTier ?? 'amber'}`]"
            :data-stagger-index="i"
          >
            <div class="skills__category-header">
              <component
                v-if="category.icon && iconMap[category.icon]"
                :is="iconMap[category.icon]"
                :size="20"
                :stroke-width="1.75"
                class="skills__category-icon"
                aria-hidden="true"
              />
              <h3 class="skills__category-name mono">{{ category.name }}</h3>
              <span class="skills__level" :class="`skills__level--${category.priority ?? 'medium'}`">
                {{ priorityLabel[category.priority ?? 'medium'] }}
              </span>
            </div>
            <ul class="skills__chips">
              <li v-for="chip in parseChips(category.items)" :key="chip" class="skills__chip mono">
                {{ chip }}
              </li>
            </ul>
            <div v-if="proofChips(category).length" class="skills__proof">
              <span class="skills__proof-label mono">证据</span>
              <RouterLink
                v-for="p in proofChips(category)"
                :key="p.slug"
                :to="`/projects/${p.slug}`"
                class="evidence"
              >{{ p.title }}</RouterLink>
            </div>
          </article>
        </div>
      </section>

      <!-- 学习路线 — 结构化垂直时间线卡片（存在 learningPath 时），否则 fallback 到 Markdown -->
      <section v-if="hasLearningPath" class="skills__growth" aria-label="学习路线">
        <div class="skills__section-head">
          <p class="skills__section-label mono">// 成长轨迹</p>
          <h2 class="skills__section-title">学习路线</h2>
        </div>

        <div class="skills__path">
          <div class="skills__path-rail" aria-hidden="true"></div>
          <ol ref="skillsLearningPath" class="skills__path-stages" data-stagger-group>
            <li
              v-for="(stage, i) in learningStages"
              :key="stage.date"
              class="skills__stage"
              :class="{ 'skills__stage--current': i === currentStageIndex }"
              :data-stagger-index="i"
            >
              <div class="skills__stage-rail">
                <span
                  class="skills__stage-node"
                  :class="{ 'skills__stage-node--current': i === currentStageIndex }"
                  aria-hidden="true"
                ></span>
              </div>
              <article class="skills__stage-card">
                <div class="skills__stage-head">
                  <span class="skills__stage-date mono">{{ stage.date }}</span>
                  <h3 class="skills__stage-title">{{ stage.title }}</h3>
                  <span
                    v-if="i === currentStageIndex"
                    class="skills__stage-badge mono"
                    aria-label="当前阶段"
                  >NOW</span>
                </div>
                <p class="skills__stage-focus mono">{{ stage.focus }}</p>
                <p class="skills__stage-desc">{{ stage.description }}</p>
              </article>
            </li>
          </ol>
        </div>
      </section>

      <!-- Fallback: 无 learningPath 时回退到 Markdown 渲染 -->
      <section v-else class="skills__growth" aria-label="成长轨迹">
        <div class="skills__section-head">
          <p class="skills__section-label mono">// 成长轨迹</p>
          <h2 class="skills__section-title">学习路线</h2>
        </div>
        <MarkdownContent :html="skills.html" />
      </section>

      <!-- 当前学习 — 结构化标签列表（仅在结构化模式下显示，避免与 Markdown 重复） -->
      <section v-if="showCurrentFocus" class="skills__focus" aria-label="当前学习">
        <div class="skills__section-head">
          <p class="skills__section-label mono">// 当下焦点</p>
          <h2 class="skills__section-title">当前学习</h2>
        </div>
        <ul ref="skillsCurrentFocus" class="skills__focus-list" data-stagger-group>
          <li
            v-for="(focus, i) in focusItems"
            :key="focus"
            class="skills__focus-chip mono"
            :data-stagger-index="i"
          >
            {{ focus }}
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* Skills — Editorial Engineering
 * 层级靠卡片尺寸（large/medium/wide）+ 等级徽章 + 图标色，
 * 无玻璃 / 无辉光 / 无装饰线。当前阶段用 accent 描边表达（语义）。 */
.skills__categories {
  margin-bottom: var(--space-12);
}

.skills__section-head {
  margin-bottom: var(--space-6);
}

.skills__section-label {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-2);
}

.skills__section-title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: var(--space-4);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
}

.skills__legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-4);
  align-items: center;
}

.skills__legend-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

.skills__legend-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.skills__legend-dot--high {
  background-color: var(--color-accent-mark);
}

.skills__legend-dot--medium {
  background-color: var(--color-text-secondary);
}

.skills__legend-dot--low {
  border: 1px dashed var(--color-text-muted);
  background-color: transparent;
}

.skills__grid {
  display: grid;
  gap: var(--space-4);
  margin-bottom: var(--space-4);
}

.skills__large-grid {
  grid-template-columns: 1fr;
}

/* 窄屏单列：2 列下 340px 内放不下最长的 nowrap chip（门禁 375px 溢出回归） */
.skills__small-grid {
  grid-template-columns: 1fr;
}

.skills__wide-grid {
  grid-template-columns: 1fr;
}

@media (min-width: 480px) {
  .skills__small-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 768px) {
  .skills__small-grid {
    grid-template-columns: 1fr;
  }
}

@media (min-width: 1024px) {
  .skills__large-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .skills__small-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* Category 卡片 — 全局 .card 规范的局部实现 */
.skills__category {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  min-width: 0; /* 允许 grid 列收缩，长 chip 不得撑破容器 */
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.skills__category:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

.skills__category--large {
  padding: var(--space-6);
}

.skills__category--medium {
  padding: var(--space-4);
}

.skills__category--wide {
  padding: var(--space-5);
  flex-direction: row;
  align-items: flex-start;
  gap: var(--space-5);
}

.skills__category--wide .skills__category-header {
  flex-shrink: 0;
  min-width: 9rem;
}

.skills__category-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.skills__category-icon {
  flex-shrink: 0;
}

.skills__category-name {
  font-size: var(--text-caption);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  margin: 0;
}

/* 能力等级标签 — 谦虚词汇（主力使用/项目实战/学习中），语义徽章 */
.skills__level {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  padding: 2px var(--space-2);
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  line-height: 1.4;
  white-space: nowrap;
}

.skills__level--high {
  color: var(--color-accent);
  border-color: var(--color-accent);
  background-color: var(--color-accent-light);
}

.skills__level--medium {
  color: var(--color-text-secondary);
  border-color: var(--color-border-strong);
}

.skills__level--low {
  color: var(--color-text-muted);
  border-style: dashed;
  opacity: 0.75;
}

.skills__category--large .skills__category-name {
  font-size: var(--text-sm);
}

/* 图标色 — 分类语义色（唯一保留的色彩区分） */
.skills__category--amber .skills__category-icon {
  color: var(--color-accent);
}

.skills__category--slate-blue .skills__category-icon {
  color: var(--color-accent-secondary);
}

.skills__category--slate .skills__category-icon {
  color: var(--color-text-muted);
}

.skills__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
  padding: 0;
  margin: 0;
}

/* Chip — 对齐全局 .tag 规范 */
.skills__chip {
  font-size: var(--text-xs);
  padding: 3px var(--space-2);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  color: var(--color-text-secondary);
  letter-spacing: var(--tracking-mono);
  line-height: 1.5;
  white-space: nowrap;
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    color var(--transition-fast) var(--ease-in-out);
}

.skills__chip:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-primary);
}

/* v4 证据链 — 能力主张 → 项目证据跳转（发丝上边线收尾行） */
.skills__proof {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.skills__proof-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
}

/* ===== Learning Path — 垂直时间线 ===== */
.skills__growth {
  margin-bottom: var(--space-12);
}

.skills__path {
  position: relative;
}

/* 垂直连接线 — 纯色发丝线（与首页成长轨迹一致） */
.skills__path-rail {
  position: absolute;
  top: var(--space-3);
  bottom: var(--space-3);
  left: 5px;
  width: 1px;
  background-color: var(--color-border);
  transform-origin: top;
}

/* S-1 轨迹绘制（签名动效 ① 第二处/最后一处配额）：
 * rail 前置于 ol，无前向兄弟选择器 → 用 :has() 从父容器判定 reveal 状态 */
.skills__path:has(> [data-reveal='ready']) .skills__path-rail {
  transform: scaleY(0);
}

.skills__path:has(> [data-reveal='visible']) .skills__path-rail {
  transform: scaleY(1);
  transition: transform var(--duration-draw) var(--ease-out);
}

.skills__path-stages {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.skills__stage {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

.skills__stage-rail {
  position: relative;
  z-index: 1;
  flex-shrink: 0;
  display: flex;
  justify-content: center;
  width: 12px;
  padding-top: var(--space-5);
}

.skills__stage-node {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: var(--color-bg);
  border: 2px solid var(--color-border-strong);
  box-shadow: 0 0 0 4px var(--color-bg);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    background-color var(--transition-fast) var(--ease-in-out);
}

/* 当前阶段节点 — amber 实心（语义"现在"） */
.skills__stage-node--current {
  border-color: var(--color-accent-mark);
  background-color: var(--color-accent-mark);
}

.skills__stage-card {
  flex: 1;
  min-width: 0;
  padding: var(--space-5);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.skills__stage-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

/* 当前阶段卡片 — accent 描边（本区唯一强调位） */
.skills__stage--current .skills__stage-card {
  border-color: var(--color-accent-mark);
}

.skills__stage--current .skills__stage-card:hover {
  border-color: var(--color-accent-strong);
}

.skills__stage-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin-bottom: var(--space-2);
}

.skills__stage-date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  flex-shrink: 0;
}

.skills__stage-title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin: 0;
}

.skills__stage--current .skills__stage-title {
  color: var(--color-accent);
}

.skills__stage-badge {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  padding: 2px var(--space-2);
  background-color: var(--color-accent-light);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-xs);
  white-space: nowrap;
  text-transform: uppercase;
  margin-left: auto;
}

.skills__stage-focus {
  font-size: var(--text-sm);
  color: var(--color-accent);
  letter-spacing: var(--tracking-mono);
  line-height: var(--leading-snug);
  margin: 0 0 var(--space-3);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.skills__stage-desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin: 0;
}

/* ===== Current Focus — Chip List ===== */
.skills__focus {
  margin-bottom: var(--space-12);
}

.skills__focus-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  list-style: none;
  padding: 0;
  margin: 0;
}

.skills__focus-chip {
  display: inline-flex;
  align-items: center;
  font-size: var(--text-sm);
  padding: var(--space-2) var(--space-4);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-mono);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    color var(--transition-fast) var(--ease-in-out);
}

.skills__focus-chip::before {
  content: '→';
  margin-right: var(--space-2);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.skills__focus-chip:hover {
  border-color: var(--color-border-strong);
}

@media (max-width: 767px) {
  .skills__category--wide {
    flex-direction: column;
    gap: var(--space-3);
  }

  .skills__category--wide .skills__category-header {
    min-width: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skills__category,
  .skills__chip,
  .skills__stage-card,
  .skills__stage-node,
  .skills__focus-chip {
    transition: none;
  }

  .skills__category:hover,
  .skills__stage-card:hover {
    transform: none;
  }
}
</style>
