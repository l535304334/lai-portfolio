<script setup lang="ts">
import { computed } from 'vue'
import { aiPractice } from 'virtual:ai-practice-content'
import { useScrollReveal } from '@/composables/useScrollReveal'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import WorkflowDiagram from '@/components/ai-practice/WorkflowDiagram.vue'

// Phase 1: Scroll Reveal — ai practice header
const { target: aiPracticeHeader } = useScrollReveal()
// 结构化卡片各 section 独立 reveal
const { target: principleCallout } = useScrollReveal()
const { target: toolsSection } = useScrollReveal()
const { target: rolesSection } = useScrollReveal()
const { target: casesSection } = useScrollReveal()
const { target: insightsSection } = useScrollReveal()

// 存在任一结构化字段时启用卡片布局，否则 fallback 到 Markdown 渲染
const hasStructured = computed(
  () =>
    !!(
      aiPractice?.principle ||
      aiPractice?.tools?.length ||
      aiPractice?.collaborationRoles?.length ||
      aiPractice?.cases?.length ||
      aiPractice?.insights?.length
    ),
)

// 人机分工色阶：含 "AI" 关键字 → slate-blue，否则 amber（人做决策 / 人审查）
function roleColorTier(role: string): 'amber' | 'slate-blue' {
  return role.includes('AI') ? 'slate-blue' : 'amber'
}
</script>

<template>
  <div v-if="aiPractice" class="page">
    <div class="container container--narrow">
      <header ref="aiPracticeHeader" class="page__header ai-practice__header" data-reveal-direction="up">
        <p class="page__eyebrow mono">// AI 实践</p>
        <h1 class="page__title">{{ aiPractice.title }}</h1>
        <p v-if="aiPractice.subtitle" class="page__subtitle">{{ aiPractice.subtitle }}</p>
      </header>

      <!-- AI 开发流程工作流图（双模式组件，替代原 Markdown ASCII 代码块） -->
      <WorkflowDiagram />

      <!-- ===== 结构化卡片布局 ===== -->
      <template v-if="hasStructured">
        <!-- 核心原则 callout — Accent Line 发丝卡（对齐 Resume.vue resume__callout） -->
        <div
          v-if="aiPractice.principle"
          ref="principleCallout"
          class="ai-practice__callout"
          data-reveal-direction="up"
        >
          <span class="ai-practice__callout-accent" aria-hidden="true"></span>
          <p class="ai-practice__callout-text">{{ aiPractice.principle }}</p>
        </div>

        <!-- AI 工具使用情况 — surface 发丝表格 -->
        <section
          v-if="aiPractice.tools?.length"
          ref="toolsSection"
          class="ai-practice__section"
          data-reveal-direction="up"
        >
          <div class="ai-practice__section-head">
            <p class="ai-practice__section-eyebrow mono">// AI 工具使用情况</p>
          </div>
          <div class="ai-practice__table">
            <table>
              <thead>
                <tr>
                  <th scope="col">工具</th>
                  <th scope="col">用途</th>
                  <th scope="col">使用项目</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="tool in aiPractice.tools" :key="tool.tool">
                  <td data-label="工具">
                    <span class="ai-practice__table-tool">{{ tool.tool }}</span>
                  </td>
                  <td data-label="用途">{{ tool.purpose }}</td>
                  <td data-label="使用项目">
                    <span class="ai-practice__table-projects mono">{{ tool.projects }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- 人机分工边界 — 3 列色阶卡片 -->
        <section
          v-if="aiPractice.collaborationRoles?.length"
          ref="rolesSection"
          class="ai-practice__section"
          data-reveal-direction="up"
        >
          <div class="ai-practice__section-head">
            <p class="ai-practice__section-eyebrow mono">// 人机分工边界</p>
          </div>
          <div class="ai-practice__roles" data-stagger-group>
            <article
              v-for="(role, i) in aiPractice.collaborationRoles"
              :key="role.role"
              class="ai-practice__role"
              :class="`ai-practice__role--${roleColorTier(role.role)}`"
              :data-stagger-index="i"
            >
              <span class="ai-practice__role-accent" aria-hidden="true"></span>
              <h3 class="ai-practice__role-title">{{ role.role }}</h3>
              <p class="ai-practice__role-desc">{{ role.responsibility }}</p>
            </article>
          </div>
        </section>

        <!-- 关键案例 — 结构化案例卡片 -->
        <section
          v-if="aiPractice.cases?.length"
          ref="casesSection"
          class="ai-practice__section"
          data-reveal-direction="up"
        >
          <div class="ai-practice__section-head">
            <p class="ai-practice__section-eyebrow mono">// 关键案例</p>
          </div>
          <div class="ai-practice__cases">
            <article
              v-for="(c, i) in aiPractice.cases"
              :key="c.title"
              class="ai-practice__case"
            >
              <header class="ai-practice__case-head">
                <span class="ai-practice__case-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
                <h3 class="ai-practice__case-title">{{ c.title }}</h3>
              </header>
              <dl class="ai-practice__case-body">
                <div class="ai-practice__case-row">
                  <dt><span class="ai-practice__tag ai-practice__tag--human">人</span></dt>
                  <dd>{{ c.human }}</dd>
                </div>
                <div class="ai-practice__case-row">
                  <dt><span class="ai-practice__tag ai-practice__tag--ai">AI</span></dt>
                  <dd>{{ c.ai }}</dd>
                </div>
                <div class="ai-practice__case-row">
                  <dt><span class="ai-practice__tag ai-practice__tag--review">审查</span></dt>
                  <dd>{{ c.review }}</dd>
                </div>
              </dl>
            </article>
          </div>
        </section>

        <!-- 个人看法 — 编号要点列表 -->
        <section
          v-if="aiPractice.insights?.length"
          ref="insightsSection"
          class="ai-practice__section"
          data-reveal-direction="up"
        >
          <div class="ai-practice__section-head">
            <p class="ai-practice__section-eyebrow mono">// 个人看法</p>
          </div>
          <ol class="ai-practice__insights">
            <li v-for="(insight, i) in aiPractice.insights" :key="i">
              <span class="ai-practice__insight-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
              <span class="ai-practice__insight-text">{{ insight }}</span>
            </li>
          </ol>
        </section>
      </template>

      <!-- ===== Fallback: Markdown 渲染（结构化字段不存在时） ===== -->
      <div v-else class="ai-practice__content">
        <MarkdownContent :html="aiPractice.html" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* System as Artifact — AI 实践
 * 结构化卡片布局：Surface + Border + Inset Bevel 建立深度
 * 色彩用于语义：人=Amber / AI=Slate-Blue / 审查=Amber */

/* ===== 核心原则 callout（对齐 Resume.vue resume__callout） ===== */
.ai-practice__callout {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-5);
  margin: var(--space-12) 0 var(--space-10);
  padding: var(--space-5) var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.ai-practice__callout-accent {
  display: block;
  width: 3px;
  height: 24px;
  background-color: var(--color-accent-mark);
  border-radius: var(--radius-xs);
  flex-shrink: 0;
}

.ai-practice__callout-text {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-body);
  line-height: var(--leading-normal);
}

/* ===== Section 通用 ===== */
.ai-practice__section {
  margin-bottom: var(--space-12);
}

.ai-practice__section:last-child {
  margin-bottom: var(--space-16);
}

.ai-practice__section-head {
  margin-bottom: var(--space-4);
}

.ai-practice__section-eyebrow {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
}

/* ===== AI 工具使用情况 — surface 表格 ===== */
.ai-practice__table {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.ai-practice__table table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}

.ai-practice__table th {
  text-align: left;
  padding: var(--space-3) var(--space-4);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
  border-bottom: 1px solid var(--color-border);
  background-color: color-mix(in srgb, var(--color-accent) 4%, transparent);
}

.ai-practice__table td {
  padding: var(--space-4);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  border-bottom: 1px solid var(--color-border);
  vertical-align: top;
  word-wrap: break-word;
}

.ai-practice__table tbody tr:last-child td {
  border-bottom: none;
}

.ai-practice__table tbody tr {
  transition: background-color var(--transition-fast) var(--ease-in-out);
}

.ai-practice__table tbody tr:hover {
  background-color: var(--color-accent-light);
}

/* 列宽：工具窄 / 用途宽 / 项目中 */
.ai-practice__table th:nth-child(1),
.ai-practice__table td:nth-child(1) {
  width: 22%;
}

.ai-practice__table th:nth-child(2),
.ai-practice__table td:nth-child(2) {
  width: 50%;
}

.ai-practice__table th:nth-child(3),
.ai-practice__table td:nth-child(3) {
  width: 28%;
}

.ai-practice__table-tool {
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
}

.ai-practice__table-projects {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* ===== 人机分工边界 — 3 列色阶卡片 ===== */
.ai-practice__roles {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.ai-practice__role {
  position: relative;
  padding: var(--space-5) var(--space-5) var(--space-5) var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  overflow: hidden;
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

.ai-practice__role-accent {
  position: absolute;
  left: 0;
  top: var(--space-4);
  bottom: var(--space-4);
  width: 3px;
  border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
}

.ai-practice__role-title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0 0 var(--space-2);
  line-height: var(--leading-heading);
}

.ai-practice__role-desc {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* Amber 色阶 — 人做决策 / 人审查 */
.ai-practice__role--amber .ai-practice__role-accent {
  background-color: var(--color-accent-mark);
}

.ai-practice__role--amber .ai-practice__role-title {
  color: var(--color-accent-strong);
}

.ai-practice__role--amber:hover {
  border-color: var(--color-accent-mark);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

/* Slate-Blue 色阶 — AI 辅助 */
.ai-practice__role--slate-blue .ai-practice__role-accent {
  background-color: var(--color-accent-secondary);
}

.ai-practice__role--slate-blue .ai-practice__role-title {
  color: var(--color-accent-secondary);
}

.ai-practice__role--slate-blue:hover {
  border-color: var(--color-accent-secondary);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

/* ===== 关键案例 — 结构化案例卡片 ===== */
.ai-practice__cases {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.ai-practice__case {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-5) var(--space-6);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.ai-practice__case:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
}

.ai-practice__case-head {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
  padding-bottom: var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

.ai-practice__case-num {
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--tracking-mono);
  flex-shrink: 0;
}

.ai-practice__case-title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0;
  line-height: var(--leading-heading);
}

.ai-practice__case-body {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.ai-practice__case-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.ai-practice__case-row dt {
  flex: 0 0 auto;
  padding-top: 1px;
}

.ai-practice__case-row dd {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* 标签 — 人=Amber / AI=Slate-Blue / 审查=Amber */
.ai-practice__tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  padding: 1px var(--space-2);
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--tracking-micro);
  border: 1px solid currentColor;
  border-radius: var(--radius-xs);
  white-space: nowrap;
}

.ai-practice__tag--human {
  color: var(--color-accent);
  background-color: color-mix(in srgb, var(--color-accent) 10%, transparent);
}

.ai-practice__tag--ai {
  color: var(--color-accent-secondary);
  background-color: color-mix(in srgb, var(--color-accent-secondary) 10%, transparent);
}

.ai-practice__tag--review {
  color: var(--color-accent);
  background-color: color-mix(in srgb, var(--color-accent) 10%, transparent);
}

/* ===== 个人看法 — 编号要点列表 ===== */
.ai-practice__insights {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.ai-practice__insights li {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: border-color var(--transition-fast) var(--ease-in-out);
}

.ai-practice__insights li:hover {
  border-color: var(--color-border-strong);
}

.ai-practice__insight-num {
  flex: 0 0 auto;
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
  letter-spacing: var(--tracking-mono);
  padding-top: 2px;
}

.ai-practice__insight-text {
  flex: 1 1 auto;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* ===== Fallback Markdown ===== */
.ai-practice__content {
  margin-top: var(--space-12);
  margin-bottom: var(--space-16);
}

/* ===== 响应式 ===== */
@media (max-width: 767px) {
  .ai-practice__callout {
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    margin: var(--space-10) 0 var(--space-8);
  }

  .ai-practice__callout-text {
    font-size: var(--text-base);
  }

  /* 表格转堆叠卡片 */
  .ai-practice__table thead {
    display: none;
  }

  .ai-practice__table table,
  .ai-practice__table tbody,
  .ai-practice__table tr,
  .ai-practice__table td {
    display: block;
    width: 100%;
  }

  .ai-practice__table tr {
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-border);
  }

  .ai-practice__table tbody tr:last-child {
    border-bottom: none;
  }

  .ai-practice__table td {
    padding: var(--space-1) 0;
    border-bottom: none;
  }

  .ai-practice__table td::before {
    content: attr(data-label) '：';
    font-family: var(--font-mono);
    font-size: var(--text-xs);
    color: var(--color-text-muted);
    letter-spacing: var(--tracking-mono);
    margin-right: var(--space-2);
  }

  .ai-practice__table td:nth-child(1) {
    padding-top: 0;
  }

  .ai-practice__table td:nth-child(1)::before {
    display: none;
  }

  /* 人机分工卡片单列堆叠 */
  .ai-practice__roles {
    grid-template-columns: minmax(0, 1fr);
  }

  .ai-practice__case {
    padding: var(--space-4) var(--space-5);
  }
}

@media (min-width: 768px) {
  .ai-practice__section {
    margin-bottom: var(--space-16);
  }
}

@media (prefers-reduced-motion: reduce) {
  .ai-practice__role,
  .ai-practice__case,
  .ai-practice__table tbody tr,
  .ai-practice__insights li {
    transition: none;
  }

  .ai-practice__role:hover {
    transform: none;
  }
}
</style>
