<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { ScanLine } from 'lucide-vue-next'
import { projectSummaries } from 'virtual:content'
import type { ProjectSummary } from '@/types/project'
import type { DemoKind } from '@/types/demo'
import ProjectCover from '@/components/project/ProjectCover.vue'
import TechXRay from '@/components/home/TechXRay.vue'
import {
  TECH_ITEMS,
  PROJECT_RADAR,
  getTechEvidenceForSlug,
} from '@/data/tech-evidence'
import { useViewTransition } from '@/composables/useViewTransition'
import { useRoleLens } from '@/composables/useRoleLens'
import { useBriefMode } from '@/composables/useBriefMode'

/**
 * 首页项目画廊（v8「四个真实交付」）
 * - 完整态：4 张极简卡（1 标题 + 1 句 ≤24 字结论 + 3 组大读数 + 1 张真实封面 + 拆解 / 源码 / 演练）
 * - 速审态（useBriefMode）：同一份数据切换为 4 行决策雷达矩阵表（项目 × 硬约束 × 核心机制 × 实测读数 × 操作）
 * - 文案 / 读数照抄 docs/V8_OPTIMIZATION_PLAN.md §3 B；硬约束与核心机制取案卷 frontmatter（PROJECT_RADAR）
 * - 与 TechXRay 联动：activeTech 锁定聚光，previewTech 悬停预览；外链与演练链接不拦截
 * - 点击卡片 / 标题 / CTA → useViewTransition().navigateWithTransition('/projects/<slug>', …)
 */

interface StatItem {
  /** 大读数主值，如 3、72、7.1%→8.9%、5,909 */
  value: string
  /** 紧随其后的单位（保留前导空格，如 " 端同仓"），保证拼接文本可读 */
  unit: string
}

interface GalleryMeta {
  /** 一句话结论（≤24 字，照抄计划 §3 B） */
  conclusion: string
  /** 封面 alt / 图注：真实截图描述（ProjectCover 用作 alt） */
  coverCaption: string
  /** 直达首页演练台 */
  demo: DemoKind
  /** 3 组实测读数 */
  stats: StatItem[]
}

interface EvidenceBadge {
  tech: string
  note: string
}

const GALLERY_META: Record<string, GalleryMeta> = {
  'jiangnan-travel': {
    conclusion: '并发派单零死锁，班线防超卖，AI 3s 熔断。',
    coverCaption: '城际班线规划推荐结果（本地规则对比 3 条直达线路、票价与余票依据）',
    demo: 'lock',
    stats: [
      { value: '3', unit: ' 端同仓' },
      { value: '3s', unit: ' 降级' },
      { value: '4', unit: ' 字段' },
    ],
  },
  'adaptive-quiz-system': {
    conclusion: '单事务跑 7 维 LinUCB，72 万次仿真纠偏。',
    coverCaption:
      '主实验学习曲线（默认参数下 LinUCB 与 Random / Weakest-first / SM-2-inspired 均衡测验正确率对比）',
    demo: 'linucb',
    stats: [
      { value: '72', unit: ' 万次' },
      { value: '7.1%→8.9%', unit: '' },
      { value: '240+', unit: ' 单测' },
    ],
  },
  'love-letter': {
    conclusion: '20 页 26 云函数，一套护栏管 9 个 AI 接口。',
    coverCaption: '小程序首页界面（演示数据：倒数纪念卡片、今日课程与日常记录快捷入口）',
    demo: 'fallback',
    stats: [
      { value: '20', unit: ' 页面' },
      { value: '26', unit: ' 云函数' },
      { value: '9', unit: ' AI 接口' },
    ],
  },
  'interactive-quiz-system': {
    conclusion: '双端同核零外网，4 层沙箱拦 6 类导入。',
    coverCaption: '离线刷题主界面（5,909 题库进度条、题目卡片与键盘 / 错题 / 复习工具栏）',
    demo: 'sandbox',
    stats: [
      { value: '5,909', unit: ' 题' },
      { value: '0', unit: ' 外链' },
      { value: '~0.2s', unit: ' 冷启' },
    ],
  },
}

const FALLBACK_META: GalleryMeta = {
  conclusion: '',
  coverCaption: '',
  demo: 'lock',
  stats: [],
}

const projects = projectSummaries
const radarBySlug = new Map(PROJECT_RADAR.map((row) => [row.slug, row]))

const activeTech = ref<string | null>(null)
const previewTech = ref<string | null>(null)
/** 当前真正驱动卡片聚光的技术：锁定优先，其次悬停预览 */
const displayTech = computed(() => activeTech.value || previewTech.value)

const { navigateWithTransition } = useViewTransition()
const { lens, option: lensOption, roleIncludes } = useRoleLens()
const { brief } = useBriefMode()
const route = useRoute()

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function categoryOf(project: ProjectSummary): string {
  return project.category ? String(project.category) : 'other'
}

const projectSlugs = computed(() => projects.map((project) => project.slug))
const isLensActive = computed(() => lens.value !== 'all')
const lensMatchedCount = computed(
  () => projects.filter((project) => roleIncludes(categoryOf(project))).length,
)

const cards = computed(() => {
  const lensActive = isLensActive.value
  const tech = displayTech.value
  return projects.map((project, index) => {
    const meta = GALLERY_META[project.slug] ?? FALLBACK_META
    const radar = radarBySlug.get(project.slug)
    const note = tech ? getTechEvidenceForSlug(tech, project.slug) : undefined
    const evidence: EvidenceBadge | null = tech && note ? { tech, note } : null
    return {
      project,
      meta,
      radar: radar ?? {
        slug: project.slug,
        constraint: project.highlight ?? '—',
        mechanism: project.subtitle ?? '—',
      },
      index,
      caseCode: project.caseCode ?? 'CASE ' + pad2(index + 1),
      fig: pad2(index + 1),
      demo: meta.demo,
      conclusion: meta.conclusion || project.subtitle || '',
      stats: meta.stats,
      readings: meta.stats.map((stat) => stat.value + stat.unit).join(' · '),
      evidence,
      isEvidence: Boolean(evidence),
      isDimmed: Boolean(tech) && !evidence,
      lensMatched: !lensActive || roleIncludes(categoryOf(project)),
    }
  })
})

/** X-Ray 锁定 / 清空 */
function onXrayChange(value: string | null) {
  activeTech.value = value
  if (!value) previewTech.value = null
}

/** X-Ray 悬停预览 */
function onXrayPreview(value: string | null) {
  previewTech.value = value ?? null
}

/** 正常左键点击卡片 / 标题 / CTA / 雷达行 → View Transition 钻孔；外链、演练与修饰键不拦截 */
function onProjectClick(event: MouseEvent, slug: string) {
  if (event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (event.defaultPrevented) return
  const target = event.target as Element | null
  if (
    target?.closest?.(
      'a[target="_blank"], .bento-card__repo, .bento-card__lab, .radar__demo',
    )
  ) {
    return
  }
  event.preventDefault()
  void navigateWithTransition('/projects/' + slug, { slug, type: 'drill-in' })
}

/**
 * 演练微章：已在首页且 URL 已是 ?demo=<kind> 时，路由 query 不变不会触发 Home 的 watch，
 * 改为派发 workbench:demo 事件重复点火（Home 监听并滚动到 #workbench）；
 * 其余情况交给 RouterLink 正常跳转 /?demo=<kind>。
 */
function onDemoClick(event: MouseEvent, demo: DemoKind) {
  if (event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (route.path !== '/' || route.query.demo !== demo) return
  event.preventDefault()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('workbench:demo', { detail: demo }))
  }
}
</script>

<template>
  <section
    id="projects"
    class="project-gallery"
    aria-labelledby="projects-title"
    :data-active-tech="activeTech ?? ''"
  >
    <div class="container">
      <div class="pg-head">
        <div class="pg-head__main">
          <p class="pg-eyebrow mono">
            <span class="section-num">02</span>{{ ' ' }}<span class="pg-eyebrow__sep" aria-hidden="true">//</span>{{ ' ' }}<span>PROJECTS</span>
          </p>
          <h2 id="projects-title" class="pg-title">四个真实交付</h2>
          <p class="pg-lede">硬约束落地，未验证边界如实标注。</p>
        </div>
        <p class="pg-head__seal mono" data-gallery-seal>
          {{ pad2(projects.length) }} 交付 · {{ TECH_ITEMS.length }} 证据
        </p>
      </div>

      <p v-if="isLensActive" class="lens-badge pg-lens" data-gallery-lens>
        当前视角：{{ lensOption.label }} · 高亮 {{ lensMatchedCount }} 个项目
      </p>

      <TechXRay
        :active-tech="activeTech"
        :project-slugs="projectSlugs"
        @update:active-tech="onXrayChange"
        @preview-tech="onXrayPreview"
      />

      <!-- 速审态：4 行决策雷达矩阵表 -->
      <div
        v-if="brief"
        class="brief-matrix-wrap radar-wrap"
        role="region"
        aria-label="决策雷达矩阵，可横向滚动"
        tabindex="0"
      >
        <table class="brief-matrix radar" data-radar>
          <caption class="sr-only">
            四个真实交付的决策雷达：项目、硬约束、核心机制、实测读数与操作
          </caption>
          <colgroup>
            <col class="radar__col radar__col--project" />
            <col class="radar__col radar__col--constraint" />
            <col class="radar__col radar__col--mechanism" />
            <col class="radar__col radar__col--readings" />
            <col class="radar__col radar__col--actions" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">项目</th>
              <th scope="col">硬约束</th>
              <th scope="col">核心机制</th>
              <th scope="col">实测读数</th>
              <th scope="col">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="card in cards"
              :key="card.project.slug"
              class="radar__row"
              :class="[
                {
                  'lens-matched': card.lensMatched && isLensActive,
                  'lens-dim': !card.lensMatched && isLensActive,
                },
                {
                  'is-dimmed': card.isDimmed,
                  'is-evidence': card.isEvidence,
                },
              ]"
              :data-slug="card.project.slug"
              @click="onProjectClick($event, card.project.slug)"
            >
              <th scope="row" class="radar__project">
                <span class="radar__case mono">{{ card.caseCode }}</span>
                <a
                  class="radar__link"
                  :href="'/projects/' + card.project.slug"
                  :aria-label="'查看 ' + card.project.title + ' 项目拆解'"
                  @click="onProjectClick($event, card.project.slug)"
                >
                  {{ card.project.title }}
                </a>
              </th>
              <td class="radar__cell">{{ card.radar.constraint }}</td>
              <td class="radar__cell">{{ card.radar.mechanism }}</td>
              <td class="radar__cell radar__readings">{{ card.readings }}</td>
              <td class="radar__actions">
                <a
                  class="radar__action"
                  :href="'/projects/' + card.project.slug"
                  @click="onProjectClick($event, card.project.slug)"
                >
                  案卷 <span aria-hidden="true">→</span>
                </a>
                <RouterLink
                  v-if="card.demo"
                  class="radar__action radar__demo"
                  :to="{ path: '/', query: { demo: card.demo } }"
                  :data-demo-link="card.demo"
                  :aria-label="'直达 ' + card.project.title + ' 对应演练台'"
                  @click="onDemoClick($event, card.demo)"
                >
                  <span aria-hidden="true">↻</span> 演练
                </RouterLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 完整态：4 张极简卡 -->
      <ul
        v-else
        id="project-gallery-grid"
        class="bento-grid"
        :class="{ 'is-spotlit': Boolean(displayTech) }"
        aria-label="核心项目卡片"
      >
        <li
          v-for="card in cards"
          :key="card.project.slug"
          class="bento-cell"
          :class="'bento-cell--' + card.project.slug"
        >
          <article
            class="bento-card project-card"
            :class="[
              {
                'lens-matched': card.lensMatched && isLensActive,
                'lens-dim': !card.lensMatched && isLensActive,
              },
              {
                'is-dimmed': card.isDimmed,
                'is-evidence': card.isEvidence,
              },
            ]"
            :data-slug="card.project.slug"
            :data-category="categoryOf(card.project)"
            :data-tech="card.project.tags?.join(' ') ?? ''"
            :data-featured="card.project.featured ? 'true' : 'false'"
            @click="onProjectClick($event, card.project.slug)"
          >
            <div class="bento-card__top">
              <span class="bento-card__case mono">{{ card.caseCode }}</span>
              <RouterLink
                v-if="card.demo"
                class="bento-card__lab"
                :to="{ path: '/', query: { demo: card.demo } }"
                :data-demo-link="card.demo"
                :aria-label="'直达 ' + card.project.title + ' 对应演练台'"
                @click="onDemoClick($event, card.demo)"
              >
                <span aria-hidden="true">↻</span> 演练
              </RouterLink>
            </div>

            <h3 class="bento-card__title">
              <a
                class="bento-card__link"
                :href="'/projects/' + card.project.slug"
                :aria-label="'查看 ' + card.project.title + ' 项目拆解'"
                @click="onProjectClick($event, card.project.slug)"
              >
                {{ card.project.title }}
              </a>
            </h3>

            <p class="bento-card__value">{{ card.conclusion }}</p>

            <ul v-if="card.stats.length" class="bento-card__stats">
              <li
                v-for="(stat, statIndex) in card.stats"
                :key="stat.value + '-' + statIndex"
                class="bento-stat"
              >
                <p class="bento-stat__value">
                  <span class="bento-stat__num">{{ stat.value }}</span><span v-if="stat.unit" class="bento-stat__unit">{{ stat.unit }}</span>
                </p>
              </li>
            </ul>

            <div class="bento-card__frame">
              <ProjectCover
                :cover="card.project.cover"
                :title="card.project.title"
                variant="thumb"
                :fig-index="card.fig"
                :caption="card.meta.coverCaption"
                :eager="card.project.featured === true"
                :vt-slug="card.project.slug"
              />
              <span
                v-if="card.evidence"
                class="bento-card__evidence"
                :data-evidence-tech="card.evidence.tech"
                :data-evidence-slug="card.project.slug"
              >
                <ScanLine :size="11" :stroke-width="2" aria-hidden="true" />
                <span class="bento-card__evidence-tech">{{ card.evidence.tech }}</span>
                <span class="bento-card__evidence-sep" aria-hidden="true">·</span>
                <span class="bento-card__evidence-note">{{ card.evidence.note }}</span>
              </span>
            </div>

            <div class="bento-card__foot">
              <a
                class="bento-card__cta"
                :href="'/projects/' + card.project.slug"
                @click="onProjectClick($event, card.project.slug)"
              >
                拆解 <span aria-hidden="true">→</span>
              </a>
              <a
                v-if="card.project.github"
                class="bento-card__repo"
                :href="card.project.github"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="'在 GitHub 查看 ' + card.project.title + ' 源码'"
              >
                源码 <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* ============================================================
   区块标题：眉标 / 标题 / 单行短句 / 精简印章
   ============================================================ */
.project-gallery {
  position: relative;
  padding: clamp(1.9rem, 4vw, 2.9rem) 0 0.5rem;
}

.pg-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 20px;
  margin-bottom: 12px;
}

.pg-head__main {
  min-width: 0;
}

.pg-eyebrow {
  margin: 0 0 6px;
  font-size: 0.68rem;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.08em;
  line-height: 1.4;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.pg-eyebrow .section-num {
  color: var(--color-accent);
}

.pg-eyebrow__sep {
  margin: 0 1px;
  color: var(--color-border-strong);
}

.pg-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.38rem, 2.4vw, 1.9rem);
  font-weight: var(--font-weight-semibold);
  line-height: 1.15;
  letter-spacing: -0.01em;
}

.pg-lede {
  margin: 6px 0 0;
  color: var(--color-text-secondary);
  font-size: 0.82rem;
  line-height: 1.6;
}

.pg-head__seal {
  flex: none;
  margin: 0;
  padding: 5px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: 0.66rem;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.04em;
  line-height: 1.35;
  white-space: nowrap;
}

.pg-lens {
  display: inline-flex;
  margin: 0 0 10px;
}

/* ============================================================
   速审态：决策雷达矩阵（复用 P1 全局 .brief-matrix 体系）
   ============================================================ */
.radar-wrap {
  margin: 0 0 4px;
  max-width: 100%;
}

.radar {
  min-width: 760px;
  table-layout: fixed;
  font-size: 0.8rem;
  line-height: 1.55;
}

.radar__col--project {
  width: 17%;
}

.radar__col--constraint {
  width: 22%;
}

.radar__col--mechanism {
  width: 24%;
}

.radar__col--readings {
  width: 21%;
}

.radar__col--actions {
  width: 16%;
}

.radar__row {
  cursor: pointer;
}

/* 首列：项目名（粘性列，横向滚动时保持可见） */
.radar th[scope='row'] {
  position: sticky;
  left: 0;
  z-index: 1;
  padding: 9px 10px 9px 12px;
  border-top: 1px solid var(--color-matrix-border);
  border-bottom: none;
  background-color: var(--color-matrix-bg);
  color: var(--color-matrix-ink);
  font-family: var(--font-body);
  font-size: 0.82rem;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0;
  line-height: 1.45;
  text-transform: none;
  text-align: left;
  white-space: normal;
  vertical-align: top;
}

.radar tbody tr:first-child th[scope='row'] {
  border-top: none;
}

.radar__case {
  display: block;
  margin-bottom: 2px;
  color: var(--color-annot);
  font-size: 0.6rem;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.06em;
  line-height: 1.4;
}

.radar__link {
  display: inline-block;
  color: var(--color-matrix-ink);
  font-size: 0.84rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1.45;
  text-decoration: none;
  text-underline-offset: 3px;
}

.radar__link:hover {
  color: var(--color-brief);
  text-decoration: underline;
}

.radar__cell {
  color: var(--color-matrix-ink);
}

.radar__readings {
  color: var(--color-text-secondary);
  font-variant-numeric: tabular-nums;
}

.radar__actions {
  white-space: nowrap;
}

.radar__action {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 0;
  color: var(--color-brief);
  font-size: 0.76rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.5;
  text-decoration: none;
  text-underline-offset: 3px;
}

.radar__action + .radar__action {
  margin-left: 9px;
}

.radar__action:hover {
  text-decoration: underline;
}

/* 聚光 / 弱化 / 视角：只改透明度与左侧标记，不破列宽与行高 */
.radar__row.is-dimmed td {
  opacity: 0.34;
}

.radar__row.is-dimmed .radar__project > * {
  opacity: 0.34;
}

.radar__row.is-evidence th[scope='row'] {
  box-shadow: inset 3px 0 0 var(--color-brief);
}

.radar__row.is-evidence .radar__link {
  color: var(--color-brief);
}

.radar__row.is-evidence .radar__case {
  color: var(--color-brief);
}

/* 视角弱化：全局 .lens-dim 的透明度落在行容器上会透出粘性列，改落到单元格内容 */
.radar__row.lens-dim {
  opacity: 1;
  filter: none;
}

.radar__row.lens-dim td,
.radar__row.lens-dim .radar__project > * {
  opacity: 0.46;
  filter: saturate(0.7);
}

/* ============================================================
   完整态：4 张极简卡（2×2）
   ============================================================ */
.bento-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
  align-items: stretch;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bento-cell {
  display: flex;
  min-width: 0;
}

.bento-card {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background-color: var(--color-card);
  box-shadow: var(--shadow-card);
  cursor: pointer;
  transition:
    border-color var(--transition-normal),
    box-shadow var(--transition-normal);
}

@media (min-width: 760px) {
  .bento-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .bento-card {
    padding: 15px;
  }
}

.bento-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card-hover);
}

.bento-card:has(.bento-card__link:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* X-Ray 聚光灯：只改透明度 / 边框，不改变尺寸与位置 */
.bento-card.is-evidence {
  border-color: var(--color-accent);
  box-shadow:
    0 0 0 1px var(--color-accent-border),
    var(--shadow-card-hover);
}

.bento-card.is-dimmed {
  opacity: 0.34;
}

.bento-card.is-dimmed:hover {
  border-color: var(--color-border);
  box-shadow: var(--shadow-card);
}

/* 卡片首行：案卷编号 + 演练微章 */
.bento-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
  margin-bottom: 6px;
}

.bento-card__case {
  font-size: 0.64rem;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.06em;
  line-height: 1.4;
  color: var(--color-accent);
  white-space: nowrap;
}

.bento-card__lab {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 8px;
  border: 1px solid var(--color-accent-border);
  border-radius: 999px;
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.35;
  white-space: nowrap;
  text-decoration: none;
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.bento-card__lab:hover {
  border-color: var(--color-accent);
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

.bento-card__title {
  margin: 0;
  font-size: 1.06rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
  letter-spacing: -0.005em;
  color: var(--color-text-primary);
}

@media (min-width: 760px) {
  .bento-card__title {
    font-size: 1.12rem;
  }
}

.bento-card__link {
  color: inherit;
  text-decoration: none;
  text-underline-offset: 4px;
}

.bento-card__link:hover {
  color: var(--color-accent);
}

.bento-card__link:focus-visible {
  text-decoration: underline;
}

.bento-card__value {
  margin: 5px 0 0;
  color: var(--color-text-secondary);
  font-size: 0.8rem;
  line-height: 1.6;
  overflow-wrap: anywhere;
}

/* 3 组大读数：主值 + 单位同一行，不换行、不撑破 375 */
.bento-card__stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 10px 0 0;
  padding: 0;
  list-style: none;
}

.bento-stat {
  min-width: 0;
}

.bento-stat__value {
  margin: 0;
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  line-height: 1.2;
  white-space: nowrap;
}

.bento-stat__num {
  font-size: clamp(1rem, 0.55rem + 1.05vw, 1.32rem);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
}

.bento-stat__unit {
  font-size: 0.62rem;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0;
  color: var(--color-text-muted);
}

/* 封面画框：真实 cover + 证据微标（深松绿，浮在画框右上） */
.bento-card__frame {
  position: relative;
  margin-top: 12px;
  border: 1px solid var(--color-border);
  border-radius: 12px;
  background-color: var(--color-surface);
  overflow: hidden;
  transition: border-color var(--transition-normal);
}

.bento-card:hover .bento-card__frame {
  border-color: var(--color-border-strong);
}

.bento-card__frame :deep(figure) {
  margin: 0;
}

.bento-card__frame :deep(.cover-stage) {
  border-radius: 11px;
}

.bento-card__evidence {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  max-width: calc(100% - 16px);
  padding: 5px 9px;
  border-radius: 7px;
  background: #1b4a3a;
  color: #f7f5ef;
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.45;
  box-shadow: 0 5px 16px -7px rgba(10, 30, 24, 0.6);
  pointer-events: none;
}

.bento-card__evidence svg {
  flex: 0 0 auto;
  margin-top: 1.5px;
}

.bento-card__evidence-tech {
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.02em;
}

.bento-card__evidence-sep {
  flex: 0 0 auto;
  opacity: 0.55;
}

.bento-card__evidence-note {
  min-width: 0;
  overflow-wrap: anywhere;
}

/* 底部操作：拆解 → / 源码 ↗ */
.bento-card__foot {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.bento-card__cta {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 36px;
  padding: 0 13px;
  border-radius: 8px;
  background-color: var(--color-ink);
  color: var(--color-ink-contrast);
  font-size: 0.78rem;
  font-weight: var(--font-weight-semibold);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition:
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.bento-card__cta:hover {
  background-color: var(--color-accent);
  color: var(--color-accent-contrast);
}

.bento-card__repo {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--color-border-strong);
  border-radius: 8px;
  color: var(--color-text-secondary);
  font-size: 0.74rem;
  font-weight: var(--font-weight-medium);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.bento-card__repo:hover {
  border-color: var(--color-ink);
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

/* 极窄屏（<360）压缩读数主值，保证 3 列不互相挤压 */
@media (max-width: 359px) {
  .bento-stat__num {
    font-size: 0.94rem;
  }

  .bento-stat__unit {
    font-size: 0.58rem;
  }
}

/* 减弱动效：关掉位移过渡，聚光 / 展开机制仍照常执行 */
@media (prefers-reduced-motion: reduce) {
  .bento-card,
  .bento-card__frame,
  .bento-card__cta,
  .bento-card__repo,
  .bento-card__lab {
    transition: none;
  }
}

/* 打印：完整态双列卡片，压成黑白可读（全站 header/footer 由全局打印规则隐藏） */
@media print {
  .project-gallery {
    padding-top: 0;
  }

  .pg-head__seal {
    border-color: #666 !important;
    background: transparent !important;
    color: #111 !important;
  }

  .pg-eyebrow,
  .pg-eyebrow .section-num,
  .pg-lede {
    color: #111 !important;
  }

  .bento-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }

  .bento-card {
    border-color: #999 !important;
    background: #fff !important;
    box-shadow: none !important;
    break-inside: avoid;
  }

  .bento-card.is-evidence {
    border-color: #111 !important;
    box-shadow: none !important;
  }

  .bento-card__case,
  .bento-card__link,
  .bento-card__value,
  .bento-stat__value,
  .bento-stat__unit {
    color: #111 !important;
  }

  .bento-card__frame {
    border-color: #999 !important;
    background: #fff !important;
  }

  .bento-card__evidence {
    border: 1px solid #111;
    background: #fff !important;
    color: #111 !important;
    box-shadow: none !important;
  }

  .bento-card__cta {
    border: 1px solid #111;
    background: #fff !important;
    color: #111 !important;
  }

  .bento-card__repo,
  .bento-card__lab {
    border-color: #111 !important;
    background: #fff !important;
    color: #111 !important;
  }
}
</style>
