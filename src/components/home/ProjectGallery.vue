<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { Briefcase, ScanLine, ShieldCheck } from 'lucide-vue-next'
import { projectSummaries } from 'virtual:content'
import type { ProjectSummary } from '@/types/project'
import type { DemoKind } from '@/types/demo'
import ProjectCover from '@/components/project/ProjectCover.vue'
import SlidingPill from '@/components/common/SlidingPill.vue'
import TechXRay from '@/components/home/TechXRay.vue'
import { TECH_ITEMS, getTechEvidenceForSlug } from '@/data/tech-evidence'
import { useViewTransition } from '@/composables/useViewTransition'
import { useRoleLens } from '@/composables/useRoleLens'
import { vPointerGlow, vTilt } from '@/composables/usePointerCraft'
import { vCount, vReveal } from '@/composables/useScrollChoreography'

/**
 * 首页项目画廊（Bento 非对称网格 + 技术栈 X-Ray 聚光灯）
 * - 数据源：virtual:content 的 projectSummaries（标题、日期、指标、技术栈、GitHub、封面）
 * - 展示层文案（一句话价值、要点、关键数字、图注）在本文件集中维护
 * - 点击卡片正文 / CTA → useViewTransition().navigateWithTransition('/projects/<slug>', …)
 *   外链（GitHub）不拦截；修饰键 / 中键 / 右键保留浏览器默认行为
 */

type CategoryFilter = 'all' | 'backend' | 'fullstack' | 'offline'

interface StatItem {
  /** 需要 v-count 数字动画时传目标数字（数字元素只放数字，后缀相邻） */
  count?: number
  /** 静态值（如 3s、7.1% → 8.9%） */
  value?: string
  /** 紧邻数字的后缀，保留前导空格（如 " 万次决策"） */
  suffix: string
  /** 数字下方的小注 */
  label?: string
}

interface PointItem {
  label: string
  text: string
}

interface GalleryMeta {
  /** 一句话价值；缺省回退到 project.subtitle */
  value?: string
  /** 主 CTA 文案（不含箭头，箭头由模板单独渲染） */
  cta: string
  /** 封面 alt 与图注 */
  coverCaption: string
  /** 关键数字（v-count 只用于 72 万次 / 20 页面 / 26 云函数 / 5,909 题） */
  stats: StatItem[]
  /** 仅江南出行：并发 / 库存 / 降级 3 要点 */
  points?: PointItem[]
  /** 企业实习徽标（仅江南出行） */
  badge?: string
  /** 第 4 张加强标签（离线安全纵深） */
  accentTag?: string
  /** 直达首页演练台（lock / linucb / fallback / sandbox） */
  demo?: DemoKind
}

const GALLERY_META: Record<string, GalleryMeta> = {
  'jiangnan-travel': {
    badge: '企业实习代表作 · 江西省江南出行运输服务有限公司 · 2026.07–08',
    value: '把网约车并发派单、班线防超卖和 3 秒 AI 熔断装进一套三端系统。',
    cta: '拆解实习代表作',
    demo: 'lock',
    coverCaption: '城际班线规划推荐结果（本地规则对比 3 条直达线路）',
    stats: [
      { value: '3', suffix: ' 端同仓', label: '乘客 / 司机 / 后台' },
      { value: '3s', suffix: ' 超时降级', label: '无重试切本地规则' },
      { value: '4', suffix: ' 个字段', label: 'Agent 入参白名单' },
    ],
    points: [
      {
        label: '并发派单',
        text: '先订单后司机统一锁序 + SKIP LOCKED，事务提交后再推 WebSocket。',
      },
      {
        label: '库存防超卖',
        text: '推荐接口不占座，下单事务锁班次，三端 HttpOnly Cookie 独立会话。',
      },
      {
        label: 'AI 降级',
        text: 'DeepSeek 只拿 4 个脱敏字段，3s 超时无重试切回本地规则。',
      },
    ],
  },
  'adaptive-quiz-system': {
    value: '在 InnoDB 单事务里跑完 7 维 LinUCB 更新，用 72 万次仿真抓出并修复覆盖收缩。',
    cta: '深入案卷',
    demo: 'linucb',
    coverCaption: '主实验学习曲线（LinUCB 与三个基线对照）',
    stats: [
      { count: 72, suffix: ' 万次决策', label: 'LinUCB 离线仿真核验' },
      { value: '7.1% → 8.9%', suffix: '', label: 'α 调优后均衡正确率' },
      { value: '240+', suffix: ' 项离线单测', label: '全部通过' },
    ],
  },
  'love-letter': {
    value: '把聊天、相册、纪念日、日记与日常打卡收进 20 个页面、26 个云函数和 9 个受控 AI 函数。',
    cta: '深入案卷',
    demo: 'fallback',
    coverCaption: '小程序首页（倒数纪念卡片、今日课程与日常记录）',
    stats: [
      { count: 20, suffix: ' 页面', label: 'Taro 四层架构' },
      { count: 26, suffix: ' 云函数', label: '微信云开发' },
      { value: '9', suffix: ' 个 AI 函数', label: '统一限流审核' },
    ],
  },
  'interactive-quiz-system': {
    value: '一个 WebView2 / Android 共用的离线内核，5,909 题零外链导入，万题检索 ~0.2s。',
    cta: '深入案卷',
    demo: 'sandbox',
    accentTag: '离线安全纵深',
    coverCaption: '离线刷题主界面（5,909 题库与键盘 / 错题 / 复习工具）',
    stats: [
      { count: 5909, suffix: ' 题', label: '离线题库' },
      { value: '0', suffix: ' 外链', label: '导入与运行零外网' },
      { value: '~0.2s', suffix: ' 冷加载', label: '万题索引' },
    ],
  },
}

const FALLBACK_META: GalleryMeta = {
  cta: '深入案卷',
  coverCaption: '',
  stats: [],
}

const FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'backend', label: 'Java 后端' },
  { value: 'fullstack', label: '全栈 / 小程序' },
  { value: 'offline', label: '跨端 / 离线' },
]

const CATEGORY_LABEL: Record<CategoryFilter, string> = {
  all: '全部',
  backend: 'Java 后端',
  fullstack: '全栈 / 小程序',
  offline: '跨端 / 离线',
}

const projects = projectSummaries

const activeCategory = ref<CategoryFilter>('all')
const activeTech = ref<string | null>(null)

const { navigateWithTransition } = useViewTransition()
const { lens, option: lensOption, roleIncludes } = useRoleLens()

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function formatCount(value: number): string {
  return value.toLocaleString('en-US')
}

function categoryOf(project: ProjectSummary): string {
  return project.category ? String(project.category) : 'other'
}

const cards = computed(() => {
  const lensActive = lens.value !== 'all'
  const list = projects.map((project, index) => {
    const meta = GALLERY_META[project.slug] ?? FALLBACK_META
    return {
      project,
      meta,
      index,
      fig: `Fig. ${pad2(index + 1)}`,
      value: meta.value || project.subtitle || '',
      evidence: activeTech.value
        ? getTechEvidenceForSlug(activeTech.value, project.slug)
        : undefined,
      lensMatched: !lensActive || roleIncludes(categoryOf(project)),
    }
  })
  return list
})

const projectSlugs = computed(() => projects.map((project) => project.slug))
const isLensActive = computed(() => lens.value !== 'all')
const lensMatchedCount = computed(
  () => projects.filter((project) => roleIncludes(categoryOf(project))).length,
)

const filterItems = computed(() =>
  FILTERS.map((filter) => ({
    value: filter.value,
    label: filter.label,
    count:
      filter.value === 'all'
        ? projects.length
        : projects.filter((project) => categoryOf(project) === filter.value).length,
  })),
)

const filteredCards = computed(() => {
  if (activeCategory.value === 'all') return cards.value
  return cards.value.filter((card) => categoryOf(card.project) === activeCategory.value)
})

const isFiltered = computed(() => activeCategory.value !== 'all')
const isSingle = computed(() => filteredCards.value.length === 1)

const resultLabel = computed(() => {
  const label = CATEGORY_LABEL[activeCategory.value]
  const count = filteredCards.value.length
  return activeCategory.value === 'all'
    ? `全部方向 · ${count} 个项目`
    : `${label} · ${count} / ${projects.length} 个项目`
})

/** SlidingPill 切换：清掉聚光灯（避免高亮刚被筛掉的卡片） */
function onFilterChange(value: string) {
  if (activeTech.value) activeTech.value = null
  if (value !== activeCategory.value) {
    activeCategory.value = value as CategoryFilter
  }
}

/** X-Ray 切换：激活时若筛选不是 all，自动回到 all，让所有命中卡片都在场 */
function onXrayChange(value: string | null) {
  activeTech.value = value
  if (value && activeCategory.value !== 'all') {
    activeCategory.value = 'all'
  }
}

/** 正常左键点击卡片 / CTA → View Transition 钻孔；外链与修饰键不拦截 */
function onProjectClick(event: MouseEvent, slug: string) {
  if (event.button !== 0) return
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
  if (event.defaultPrevented) return
  // 外链（GitHub 等 target=_blank）不拦截，交给浏览器默认行为
  const target = event.target as Element | null
  if (target?.closest?.('a[target="_blank"], .bento-card__repo, .bento-card__lab')) return
  event.preventDefault()
  void navigateWithTransition(`/projects/${slug}`, { slug, type: 'drill-in' })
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
      <header class="pg-head">
        <div class="pg-head__main">
          <p class="pg-eyebrow mono">
            <span class="pg-eyebrow__text">
              <span class="section-num">02</span>{{ ' ' }}<span class="pg-eyebrow__sep" aria-hidden="true">//</span>{{ ' ' }}<span>VERIFIED ARCHIVES · 实证案卷</span>
            </span>
          </p>
          <h2 id="projects-title" class="pg-title">四个真实交付</h2>
          <p class="pg-lede">
            每一项都带着硬约束落地，也坦诚写下尚未验证的边界。按方向筛选，或打开下方 X-Ray
            反查某项技术究竟落在哪一行证据里。
          </p>
        </div>
        <div class="pg-head__seal" aria-hidden="true">
          <span class="pg-head__seal-text">
            <strong class="pg-head__seal-num mono">{{ pad2(projects.length) }}</strong>
            项交付 / {{ TECH_ITEMS.length }} 条技术证据 / 0 虚构指标
          </span>
        </div>
      </header>

      <div class="pg-controls">
        <SlidingPill
          v-model="activeCategory"
          :items="filterItems"
          aria-label="按项目方向筛选"
          size="md"
          tone="ink"
          role="group"
          @change="onFilterChange"
        />
        <p class="pg-controls__meta" aria-live="polite" aria-atomic="true">
          {{ resultLabel }}
        </p>
      </div>

      <p v-if="isLensActive" class="lens-badge pg-lens" data-gallery-lens>
        当前视角：{{ lensOption.label }} · 已高亮 {{ lensMatchedCount }} 个项目
      </p>

      <TechXRay
        :active-tech="activeTech"
        :project-slugs="projectSlugs"
        @update:active-tech="onXrayChange"
      />

      <ul
        id="project-gallery-grid"
        class="bento-grid"
        :class="{
          'is-filtered': isFiltered,
          'is-single': isSingle,
          'is-spotlit': Boolean(activeTech),
        }"
        aria-label="核心项目卡片"
      >
        <li
          v-for="card in filteredCards"
          :key="card.project.slug"
          class="bento-cell"
          :class="`bento-cell--${card.project.slug}`"
          v-reveal="card.index * 55"
        >
          <article
            class="bento-card project-card"
            :class="[
              `bento-card--${card.project.slug}`,
              {
                'lens-matched': card.lensMatched && isLensActive,
                'lens-dim': !card.lensMatched && isLensActive,
              },
              {
                'is-dimmed': Boolean(activeTech) && !card.evidence,
                'is-evidence': Boolean(activeTech) && Boolean(card.evidence),
              },
            ]"
            :data-slug="card.project.slug"
            :data-category="categoryOf(card.project)"
            :data-tech="card.project.tags?.join(' ') ?? ''"
            :data-featured="card.project.featured ? 'true' : 'false'"
            v-pointer-glow
            v-tilt
            @click="onProjectClick($event, card.project.slug)"
          >
            <div class="bento-card__inner">
              <!-- 标题 / 一句话价值 -->
              <div class="bento-card__lead">
                <div class="bento-card__meta">
                  <span class="bento-card__meta-main">
                    <span v-if="card.meta.badge" class="bento-card__badge">
                      <Briefcase :size="12" :stroke-width="1.9" aria-hidden="true" />
                      <span>{{ card.meta.badge }}</span>
                    </span>
                    <span v-else class="bento-card__kicker mono">{{ card.project.date }}</span>
                    <span v-if="card.meta.accentTag" class="bento-card__accent-tag">
                      <ShieldCheck :size="12" :stroke-width="1.9" aria-hidden="true" />
                      <span>{{ card.meta.accentTag }}</span>
                    </span>
                  </span>
                  <span class="bento-card__index mono" aria-hidden="true">
                    {{ pad2(card.index + 1) }} / {{ pad2(cards.length) }}
                  </span>
                </div>

                <h3 class="bento-card__title">
                  <a
                    class="bento-card__link"
                    :href="`/projects/${card.project.slug}`"
                    :aria-label="`查看 ${card.project.title} 项目拆解`"
                    @click="onProjectClick($event, card.project.slug)"
                  >
                    {{ card.project.title }}
                  </a>
                </h3>

                <p class="bento-card__value">{{ card.value }}</p>
              </div>

              <!-- 封面画框（ProjectCover 的 thumb 根带 data-tilt-frame / data-vt-home） -->
              <div class="bento-card__media">
                <div class="bento-card__frame project-card__thumb">
                  <ProjectCover
                    :cover="card.project.cover"
                    :title="card.project.title"
                    variant="thumb"
                    :fig-index="pad2(card.index + 1)"
                    :caption="card.meta.coverCaption"
                    :eager="card.project.featured === true"
                    :vt-slug="card.project.slug"
                  />
                </div>
                <p v-if="card.meta.coverCaption" class="bento-card__figcaption">
                  <span class="bento-card__fig mono">{{ card.fig }}</span>
                  <span class="bento-card__figtext">{{ card.meta.coverCaption }}</span>
                </p>

                <span
                  v-if="activeTech && card.evidence"
                  class="bento-card__evidence"
                  :data-evidence-tech="activeTech"
                  :data-evidence-slug="card.project.slug"
                >
                  <ScanLine :size="11" :stroke-width="2" aria-hidden="true" />
                  <span class="bento-card__evidence-tech">{{ activeTech }}</span>
                  <span class="bento-card__evidence-sep" aria-hidden="true">·</span>
                  <span class="bento-card__evidence-note">{{ card.evidence }}</span>
                </span>
              </div>

              <!-- 要点 / 数字 / 真实指标 / 技术栈 -->
              <div class="bento-card__details">
                <ul v-if="card.meta.points?.length" class="bento-card__points">
                  <li
                    v-for="(point, pointIndex) in card.meta.points"
                    :key="point.label"
                    class="bento-point"
                  >
                    <span class="bento-point__idx mono" aria-hidden="true">
                      {{ pad2(pointIndex + 1) }}
                    </span>
                    <p class="bento-point__body">
                      <strong class="bento-point__label">{{ point.label }}：</strong>{{ point.text }}
                    </p>
                  </li>
                </ul>

                <ul v-if="card.meta.stats.length" class="bento-card__stats">
                  <li
                    v-for="(stat, statIndex) in card.meta.stats"
                    :key="`${stat.label ?? ''}-${stat.suffix}-${stat.count ?? stat.value ?? statIndex}`"
                    class="bento-stat"
                  >
                    <p class="bento-stat__value">
                      <template v-if="stat.count !== undefined">
                        <span class="bento-stat__num" v-count="stat.count ?? 0">{{
                          formatCount(stat.count ?? 0)
                        }}</span
                        ><span class="bento-stat__suffix">{{ stat.suffix }}</span>
                      </template>
                      <template v-else>
                        <span class="bento-stat__num bento-stat__num--static">{{ stat.value }}</span
                        ><span v-if="stat.suffix" class="bento-stat__suffix">{{ stat.suffix }}</span>
                      </template>
                    </p>
                    <p v-if="stat.label" class="bento-stat__label">{{ stat.label }}</p>
                  </li>
                </ul>

                <ul
                  v-if="card.project.tags?.length"
                  class="bento-card__tags"
                  :aria-label="`${card.project.title} 技术栈`"
                >
                  <li
                    v-for="tag in card.project.tags.slice(0, 5)"
                    :key="tag"
                    class="bento-card__tag"
                  >
                    {{ tag }}
                  </li>
                </ul>
              </div>

              <!-- 主 CTA + GitHub 外链（外链在覆盖层之上，不拦截） -->
              <div class="bento-card__foot">
                <a
                  class="bento-card__cta"
                  :href="`/projects/${card.project.slug}`"
                  @click="onProjectClick($event, card.project.slug)"
                >
                  <span class="bento-card__cta-label">
                    {{ card.meta.cta }} <span class="bento-card__arrow" aria-hidden="true">→</span>
                  </span>
                </a>
                <RouterLink
                  v-if="card.meta.demo"
                  class="bento-card__lab"
                  :to="{ path: '/', query: { demo: card.meta.demo } }"
                  :data-demo-link="card.meta.demo"
                  :aria-label="`直达 ${card.project.title} 对应演练台`"
                >
                  <span class="bento-card__lab-label">
                    直达演练 <span class="bento-card__lab-arrow" aria-hidden="true">↻</span>
                  </span>
                </RouterLink>
                <a
                  v-if="card.project.github"
                  class="bento-card__repo"
                  :href="card.project.github"
                  target="_blank"
                  rel="noopener noreferrer"
                  :aria-label="`在 GitHub 查看 ${card.project.title} 源码`"
                >
                  <span class="bento-card__repo-label">
                    源码 <span class="bento-card__repo-arrow" aria-hidden="true">↗</span>
                  </span>
                </a>
              </div>
            </div>
          </article>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
/* ============================================================
   区块标题
   ============================================================ */
.project-gallery {
  position: relative;
  padding: clamp(2.4rem, 5vw, 3.8rem) 0 0.5rem;
}

.pg-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 18px 36px;
  margin-bottom: 22px;
}

.pg-head__main {
  min-width: 0;
}

.pg-eyebrow {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin: 0 0 11px;
  color: var(--color-text-muted);
  font-size: 0.66rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1.4;
}

.pg-eyebrow__sep {
  color: var(--color-accent);
  letter-spacing: -0.02em;
  opacity: 0.7;
}

.pg-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.65rem, 3.2vw, 2.15rem);
  font-weight: 600;
  letter-spacing: -0.035em;
  line-height: 1.12;
}

.pg-lede {
  max-width: 60ch;
  margin: 11px 0 0;
  color: var(--color-text-secondary);
  font-size: 0.92rem;
  line-height: 1.75;
}

.pg-head__seal {
  display: flex;
  align-items: flex-end;
  flex: 0 0 auto;
  padding-bottom: 6px;
}

.pg-head__seal-text {
  max-width: 19rem;
  color: var(--color-text-muted);
  font-size: 0.64rem;
  letter-spacing: 0.03em;
  line-height: 1.7;
  text-align: right;
}

.pg-head__seal-num {
  color: var(--color-accent);
  font-size: clamp(1.6rem, 2.6vw, 2.1rem);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.05em;
  line-height: 0.9;
  margin-right: 0.12em;
}

/* ============================================================
   筛选行
   ============================================================ */
.pg-controls {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 18px;
  min-width: 0;
  margin-bottom: 14px;
}

.pg-controls__meta {
  margin: 0;
  color: var(--color-text-muted);
  font-size: 0.72rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  white-space: nowrap;
}

.pg-lens {
  display: inline-flex;
  margin: 0 0 12px;
}

/* ============================================================
   Bento 网格：行 1 全宽 / 行 2 7+5 / 行 3 全宽紧凑
   ============================================================ */
.bento-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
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
  --card-pad: 18px;
  position: relative;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  padding: var(--card-pad);
  border: 1px solid var(--color-border);
  border-radius: 16px;
  background-color: var(--color-card);
  box-shadow: var(--shadow-card);
  transition:
    border-color 200ms var(--ease-out),
    box-shadow 260ms var(--ease-out);
}

/* v-pointer-glow 写入的 --mx / --my 只做柔和的暖色光晕，不改变布局 */
.bento-card::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: radial-gradient(
    440px circle at var(--mx, 50%) var(--my, 50%),
    var(--color-accent-subtle),
    transparent 68%
  );
  opacity: 0;
  pointer-events: none;
  transition: opacity 260ms var(--ease-out);
}

.bento-card:hover::before {
  opacity: 1;
}

.bento-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-card-hover);
}

/* hover 只做边框 / 阴影 / 柔光与画框 tilt，不改变卡片盒模型位置，避免测试与指针抖动 */

.bento-card:has(.bento-card__link:focus-visible) {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
}

/* X-Ray 聚光灯状态：只改透明度 / 缩放 / 边框，不改变尺寸与位置 */
.bento-card.is-evidence {
  border-color: var(--color-accent);
  box-shadow:
    0 0 0 1px var(--color-accent-border),
    var(--shadow-card-hover);
}

.bento-card.is-dimmed {
  opacity: 0.34;
  transform: scale(0.985);
}

.bento-card.is-dimmed:hover {
  border-color: var(--color-border);
  box-shadow: var(--shadow-card);
  transform: scale(0.985);
}

.bento-card.is-dimmed::before {
  opacity: 0;
}

/* ---------- 卡片内部网格 ---------- */
.bento-card__inner {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr);
  grid-template-areas:
    'lead'
    'media'
    'details'
    'foot';
  gap: 15px;
  align-items: start;
  min-width: 0;
}

.bento-card__lead,
.bento-card__details,
.bento-card__foot {
  min-width: 0;
}

.bento-card__lead {
  grid-area: lead;
}

.bento-card__media {
  position: relative;
  grid-area: media;
  min-width: 0;
}

.bento-card__details {
  grid-area: details;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.bento-card__foot {
  grid-area: foot;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 10px;
  padding-top: 2px;
}

/* ---------- 标题区 ---------- */
.bento-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 10px;
  min-height: 20px;
  margin-bottom: 9px;
}

.bento-card__meta-main {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 8px;
  min-width: 0;
}

.bento-card__badge {
  display: inline-flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  padding: 4px 9px;
  border: 1px solid var(--color-accent-border);
  border-radius: 7px;
  background: var(--color-accent-subtle);
  color: var(--color-accent);
  font-size: 0.66rem;
  font-weight: 500;
  letter-spacing: 0.01em;
  line-height: 1.45;
}

.bento-card__badge svg {
  flex: 0 0 auto;
  margin-top: 1.5px;
}

.bento-card__badge > span {
  min-width: 0;
  overflow-wrap: anywhere;
}

.bento-card__accent-tag {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 9px;
  border: 1px solid var(--color-accent);
  border-radius: 7px;
  background: var(--color-accent-subtle);
  color: var(--color-accent);
  font-size: 0.66rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  line-height: 1.45;
  white-space: nowrap;
}

.bento-card__accent-tag svg {
  flex: 0 0 auto;
}

.bento-card__kicker {
  color: var(--color-text-muted);
  font-size: 0.64rem;
  letter-spacing: 0.03em;
  line-height: 1.5;
}

.bento-card__index {
  flex: 0 0 auto;
  margin-left: auto;
  color: var(--color-text-muted);
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  line-height: 1.5;
  white-space: nowrap;
}

.bento-card__title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.32rem, 3.4vw, 1.62rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  line-height: 1.22;
  text-wrap: balance;
}

.bento-card--jiangnan-travel .bento-card__title {
  font-size: clamp(1.6rem, 3.2vw, 2.05rem);
  letter-spacing: -0.035em;
}

.bento-card__link {
  color: inherit;
  text-decoration: none;
  transition: color 180ms var(--ease-out);
}

/* 整卡可点：标题链接的透明覆盖层；外链与 CTA 以更高 z-index 浮在其上 */
.bento-card__link::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 1;
  border-radius: inherit;
}

.bento-card:hover .bento-card__link {
  color: var(--color-accent);
}

.bento-card__value {
  max-width: 52ch;
  margin: 9px 0 0;
  color: var(--color-text-secondary);
  font-size: 0.86rem;
  line-height: 1.72;
}

.bento-card--jiangnan-travel .bento-card__value {
  max-width: 46ch;
  font-size: 0.92rem;
}

/* ---------- 封面画框 ---------- */
.bento-card__frame {
  position: relative;
  border: 1px solid var(--color-border);
  border-radius: 14px;
  background: var(--color-surface);
  transition: border-color 180ms var(--ease-out);
}

.bento-card__frame :deep(figure) {
  margin: 0;
}

.bento-card__frame :deep(.cover-stage) {
  border-radius: 13px;
}

.bento-card:hover .bento-card__frame {
  border-color: var(--color-border-strong);
}

.bento-card--jiangnan-travel .bento-card__frame {
  border-color: var(--color-border-strong);
  box-shadow: 0 16px 36px -30px rgba(25, 24, 21, 0.42);
}

.bento-card__figcaption {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 8px 2px 0;
  color: var(--color-text-muted);
  font-size: 0.68rem;
  line-height: 1.55;
}

.bento-card__fig {
  flex: 0 0 auto;
  color: var(--color-accent);
  font-size: 0.6rem;
  letter-spacing: 0.04em;
}

.bento-card__figtext {
  min-width: 0;
}

/* ---------- X-Ray 证据微标（深松绿，浮在画框右上） ---------- */
.bento-card__evidence {
  position: absolute;
  top: 9px;
  right: 9px;
  z-index: 4;
  display: inline-flex;
  align-items: flex-start;
  gap: 5px;
  max-width: calc(100% - 18px);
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

/* ---------- 3 要点（仅 featured） ---------- */
.bento-card__points {
  display: flex;
  flex-direction: column;
  gap: 7px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bento-point {
  display: flex;
  align-items: baseline;
  gap: 9px;
  min-width: 0;
}

.bento-point + .bento-point {
  padding-top: 7px;
  border-top: 1px dashed var(--color-border);
}

.bento-point__idx {
  flex: 0 0 auto;
  color: var(--color-accent);
  font-size: 0.6rem;
  letter-spacing: 0.05em;
  line-height: 1.7;
}

.bento-point__body {
  min-width: 0;
  margin: 0;
  color: var(--color-text-secondary);
  font-size: 0.8rem;
  line-height: 1.66;
}

.bento-point__label {
  color: var(--color-text-primary);
  font-weight: 600;
}

/* ---------- 关键数字（v-count） ---------- */
.bento-card__stats {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 10px 22px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bento-stat {
  min-width: 0;
}

.bento-stat__value {
  margin: 0;
  color: var(--color-text-primary);
  line-height: 1.15;
}

.bento-stat__num {
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: clamp(1.16rem, 1.8vw, 1.4rem);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.04em;
  white-space: nowrap;
}

.bento-stat__num--static {
  letter-spacing: -0.02em;
}

.bento-stat__suffix {
  color: var(--color-text-secondary);
  font-size: 0.72rem;
  font-weight: 500;
  letter-spacing: 0.01em;
}

.bento-stat__label {
  margin: 4px 0 0;
  color: var(--color-text-muted);
  font-size: 0.63rem;
  letter-spacing: 0.01em;
  line-height: 1.45;
}

/* ---------- 技术栈标签 ---------- */
.bento-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.bento-card__tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 7px;
  border-radius: 5px;
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.01em;
  line-height: 1.5;
  white-space: nowrap;
}

/* ---------- 底部操作 ---------- */
.bento-card__cta {
  position: relative;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 36px;
  padding: 0 15px;
  border-radius: 9px;
  background: var(--color-ink);
  color: var(--color-ink-contrast);
  font-size: 0.78rem;
  font-weight: 600;
  letter-spacing: 0.01em;
  text-decoration: none;
  transition:
    background-color 160ms var(--ease-out),
    color 160ms var(--ease-out);
}

.bento-card__cta:hover {
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.bento-card__arrow {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 0.82em;
  line-height: 1;
  transition: transform 180ms var(--ease-out);
}

.bento-card__cta:hover .bento-card__arrow {
  transform: translateX(2px);
}

.bento-card__repo {
  position: relative;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--color-border-strong);
  border-radius: 9px;
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 0.74rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    border-color 160ms var(--ease-out),
    background-color 160ms var(--ease-out),
    color 160ms var(--ease-out);
}

.bento-card__repo:hover {
  border-color: var(--color-ink);
  background: var(--color-surface);
  color: var(--color-text-primary);
}

.bento-card__repo-arrow {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 0.8em;
  line-height: 1;
  transition: transform 180ms var(--ease-out);
}

.bento-card__repo:hover .bento-card__repo-arrow {
  transform: translate(1.5px, -1.5px);
}

.bento-card__lab {
  position: relative;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 36px;
  padding: 0 11px;
  border: 1px solid var(--color-accent-border);
  border-radius: 9px;
  background: var(--color-accent-subtle);
  color: var(--color-accent);
  font-size: 0.74rem;
  font-weight: 500;
  text-decoration: none;
  transition:
    border-color 160ms var(--ease-out),
    background-color 160ms var(--ease-out),
    color 160ms var(--ease-out);
}

.bento-card__lab:hover {
  border-color: var(--color-accent);
  background: var(--color-accent);
  color: var(--color-accent-contrast);
}

.bento-card__lab-arrow {
  display: inline-block;
  line-height: 1;
  transition: transform 180ms var(--ease-out);
}

.bento-card__lab:hover .bento-card__lab-arrow {
  transform: rotate(180deg);
}

.bento-card__cta:focus-visible,
.bento-card__repo:focus-visible,
.bento-card__lab:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 3px;
}

/* ============================================================
   响应式：<640 单列 / 640–899 双列 / ≥900 十二列 bento
   ============================================================ */
@media (max-width: 639px) {
  .pg-head {
    align-items: flex-start;
  }

  .pg-head__seal {
    display: none;
  }

  .pg-controls__meta {
    white-space: normal;
  }
}

@media (min-width: 640px) {
  .bento-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
  }

  .bento-card {
    --card-pad: 22px;
  }

  /* 默认（all）：featured 与 interactive 通栏，adaptive / love 各占一列 */
  .bento-cell--jiangnan-travel,
  .bento-cell--interactive-quiz-system {
    grid-column: 1 / -1;
  }

  /* 纵向卡：媒体在上；底部操作贴底 */
  .bento-card--adaptive-quiz-system .bento-card__inner,
  .bento-card--love-letter .bento-card__inner {
    grid-template-rows: auto auto 1fr auto;
  }

  /* featured：左文右图 */
  .bento-card--jiangnan-travel .bento-card__inner {
    grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
    grid-template-areas:
      'lead media'
      'details media'
      'foot media';
    grid-template-rows: auto 1fr auto;
    gap: 16px 24px;
  }

  /* interactive：左图右文（与 featured 反向） */
  .bento-card--interactive-quiz-system .bento-card__inner {
    grid-template-columns: minmax(0, 0.38fr) minmax(0, 0.62fr);
    grid-template-areas:
      'media lead'
      'media details'
      'media foot';
    grid-template-rows: auto 1fr auto;
    gap: 14px 24px;
  }

  .bento-card--jiangnan-travel .bento-card__media,
  .bento-card--interactive-quiz-system .bento-card__media {
    align-self: start;
  }

  /* 筛选后：布局收敛为整齐双列，全部纵向（媒体在上） */
  .bento-grid.is-filtered .bento-cell {
    grid-column: span 1;
  }

  .bento-grid.is-filtered .bento-card__inner {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      'lead'
      'media'
      'details'
      'foot';
    grid-template-rows: auto auto 1fr auto;
    gap: 15px;
  }

  /* 筛选后只剩 1 张：通栏并改为左图右文，避免手机画框被拉成宽幅 */
  .bento-grid.is-single .bento-cell {
    grid-column: 1 / -1;
  }

  .bento-grid.is-single .bento-card__inner {
    grid-template-columns: minmax(0, 0.4fr) minmax(0, 0.6fr);
    grid-template-areas:
      'media lead'
      'media details'
      'media foot';
    grid-template-rows: auto 1fr auto;
    gap: 16px 24px;
  }

  .bento-grid.is-single .bento-card__media {
    align-self: start;
  }
}

@media (min-width: 900px) {
  .bento-grid {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 20px;
  }

  .bento-cell--jiangnan-travel {
    grid-column: 1 / -1;
  }

  .bento-cell--adaptive-quiz-system {
    grid-column: span 7;
  }

  .bento-cell--love-letter {
    grid-column: span 5;
  }

  .bento-cell--interactive-quiz-system {
    grid-column: 1 / -1;
  }

  .bento-card--jiangnan-travel .bento-card__inner {
    grid-template-columns: minmax(0, 1.06fr) minmax(0, 0.94fr);
    gap: 18px 28px;
  }

  .bento-card__inner {
    gap: 16px;
  }

  .bento-grid.is-filtered {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .bento-grid.is-single {
    grid-template-columns: minmax(0, 1fr);
  }

  /* 筛选后：清除默认 bento 跨列（jiangnan / interactive 通栏、adaptive 7 / love 5），
     让 2 卡整齐并排、单卡通栏，避免在 2 列 / 1 列网格里生成隐式轨道 */
  .bento-grid.is-filtered .bento-cell {
    grid-column: span 1;
  }

  .bento-grid.is-single .bento-cell {
    grid-column: 1 / -1;
  }

  .bento-grid.is-single .bento-card__inner {
    grid-template-columns: minmax(0, 0.4fr) minmax(0, 0.6fr);
    grid-template-areas:
      'media lead'
      'media details'
      'media foot';
    grid-template-rows: auto 1fr auto;
    gap: 18px 28px;
  }
}

@media (max-width: 380px) {
  .bento-card {
    --card-pad: 16px;
  }

  .bento-card__evidence {
    top: 7px;
    right: 7px;
    max-width: calc(100% - 14px);
  }

}

@media (prefers-reduced-motion: reduce) {
  .bento-card,
  .bento-card::before,
  .bento-card__link,
  .bento-card__frame,
  .bento-card__cta,
  .bento-card__arrow,
  .bento-card__repo,
  .bento-card__repo-arrow,
  .bento-card__lab,
  .bento-card__lab-arrow {
    transition: none;
  }

  .bento-card__lab:hover .bento-card__lab-arrow {
    transform: none;
  }

}
</style>
