<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, ArrowUpRight, LayoutGrid, RefreshCw } from 'lucide-vue-next'
import { projectDetails } from 'virtual:project-detail'
import ProjectCover from '@/components/project/ProjectCover.vue'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import ChallengeAccordion from '@/components/project/ChallengeAccordion.vue'
import ArchitectureDiagram from '@/components/project/ArchitectureDiagram.vue'
import CodeBlueprint from '@/components/project/CodeBlueprint.vue'
import InterviewDrawer from '@/components/project/InterviewDrawer.vue'
import SlidingPill from '@/components/common/SlidingPill.vue'
import { useViewTransition } from '@/composables/useViewTransition'

const route = useRoute()
const router = useRouter()
const { navigateWithTransition } = useViewTransition()

type TabValue = 'challenges' | 'blueprints' | 'architecture' | 'interview'
const TAB_VALUES: TabValue[] = ['challenges', 'blueprints', 'architecture', 'interview']
const tabItems: Array<{ value: TabValue; label: string }> = [
  { value: 'challenges', label: '01 核心难点' },
  { value: 'blueprints', label: '02 源码蓝图' },
  { value: 'architecture', label: '03 分层架构' },
  { value: 'interview', label: '04 面试追问' },
]

function isTabValue(value: unknown): value is TabValue {
  return typeof value === 'string' && (TAB_VALUES as string[]).includes(value)
}

const slug = computed(() => String(route.params.slug))
const currentIndex = computed(() => projectDetails.findIndex((p) => p.slug === slug.value))
const project = computed(() =>
  currentIndex.value >= 0 ? projectDetails[currentIndex.value] ?? null : null,
)

/** 首图（封面）+ 补充图表，统一去重后的灯箱合集 */
const unifiedGallery = computed<Array<{ src: string; caption: string }>>(() => {
  if (!project.value) return []
  const items: Array<{ src: string; caption: string }> = []
  const seen = new Set<string>()
  const push = (src?: string, caption?: string) => {
    if (!src || seen.has(src)) return
    seen.add(src)
    items.push({ src, caption: caption ?? '' })
  }
  push(project.value.cover, project.value.coverCaption)
  for (const item of project.value.gallery ?? []) push(item.src, item.caption)
  return items
})

/* ===== 4 视窗 / 通览 ===== */
const activeTab = ref<TabValue>('challenges')
const overview = ref(false)
const tabsRef = ref<HTMLElement | null>(null)
const railRef = ref<HTMLElement | null>(null)

function isPaneVisible(tab: TabValue): boolean {
  return overview.value || activeTab.value === tab
}

function onSelectTab(value: string) {
  if (!isTabValue(value)) return
  overview.value = false
  activeTab.value = value
}

function toggleOverview() {
  overview.value = !overview.value
}

/**
 * SlidingPill 点击当前已选中的 tab 不会 emit（内部直接 return），
 * 通览展开时点回当前视窗需要由包裹层兜底收起通览。
 */
function onTabsClick(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  const btn = target.closest<HTMLElement>('.sliding-pill__item')
  if (!btn) return
  const value = btn.dataset.value
  if (!isTabValue(value)) return
  overview.value = false
  activeTab.value = value
}

/** 给 SlidingPill 内部按钮补 id / data-* 钩子，供门禁与 a11y 关联 */
function syncTabHooks() {
  const root = tabsRef.value
  if (!root) return
  root.querySelectorAll<HTMLElement>('.sliding-pill__item').forEach((btn) => {
    const value = btn.dataset.value
    if (!isTabValue(value)) return
    btn.id = `detail-tab-${value}`
    btn.dataset.detailTab = value
  })
}

/* ===== 难点折叠状态 ===== */
const openChallenges = ref<string[]>([])

function challengeIdFromHash(): string | null {
  if (typeof window === 'undefined') return null
  const raw = window.location.hash.replace(/^#/, '')
  if (!raw) return null
  let id = raw
  try {
    id = decodeURIComponent(raw)
  } catch {
    // 保留原始 hash 尝试匹配
  }
  return id
}

/** 深链优先只展开目标难点；无 hash 时默认展开第一条 */
function firstChallengeIds(): string[] {
  const list = project.value?.challenges ?? []
  if (!list.length) return []
  const hashId = challengeIdFromHash()
  if (hashId && list.some((challenge) => challenge.id === hashId)) return [hashId]
  const first = list[0]
  return first ? [first.id] : []
}

/* ===== 深链：切 01 · 展开目标 · 滚动到卡片 · 短暂高亮 ===== */
let hashScrollTimers: number[] = []
let flashTimer: number | null = null

function clearHashScrollTimers() {
  hashScrollTimers.forEach((id) => window.clearTimeout(id))
  hashScrollTimers = []
}

function clearFlash() {
  if (flashTimer !== null) {
    window.clearTimeout(flashTimer)
    flashTimer = null
  }
}

/** NavBar 高度 + 移动端横向 sticky rail 高度，避免目标卡片被粘性栏遮住 */
function stickyOffset(): number {
  const nav = document.querySelector<HTMLElement>('.nav')
  const navH = nav ? nav.getBoundingClientRect().height : 64
  let offset = navH + 12
  const rail = railRef.value
  if (rail && window.matchMedia('(max-width: 1079px)').matches) {
    offset += rail.getBoundingClientRect().height + 8
  }
  return offset
}

function scrollToChallenge(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - stickyOffset())
  window.scrollTo({ top, left: 0, behavior: 'auto' })
}

function flashChallenge(id: string) {
  const card = document.getElementById(id)
  if (!card) return
  clearFlash()
  if (!card.classList.contains('is-flash')) card.classList.add('is-flash')
  flashTimer = window.setTimeout(() => {
    card.classList.remove('is-flash')
    flashTimer = null
  }, 1400)
}

function revealHash() {
  if (typeof window === 'undefined') return
  const list = project.value?.challenges ?? []
  const id = challengeIdFromHash()
  if (!id || !list.some((challenge) => challenge.id === id)) return
  overview.value = false
  activeTab.value = 'challenges'
  if (!openChallenges.value.includes(id)) {
    openChallenges.value = [...openChallenges.value, id]
  }
  clearHashScrollTimers()
  const timers: number[] = []
  for (const delay of [90, 360, 820]) {
    timers.push(
      window.setTimeout(() => {
        scrollToChallenge(id)
        if (delay === 90) flashChallenge(id)
      }, delay),
    )
  }
  hashScrollTimers = timers
  nextTick(() => {
    syncTabHooks()
    scrollToChallenge(id)
    flashChallenge(id)
  })
}

function onHashChange() {
  revealHash()
}

/** 点击难点标题时同步 URL hash；深链加载本身不改写 */
function onChallengeAreaClick(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element)) return
  if (target.closest('.challenge-copy')) return
  const toggle = target.closest<HTMLElement>('.challenge-card__toggle')
  if (!toggle) return
  const card = toggle.closest<HTMLElement>('[data-challenge-card]')
  const id = card?.dataset.challengeCard
  if (!id) return
  nextTick(() => {
    const expanded = toggle.getAttribute('aria-expanded') === 'true'
    const base = window.location.pathname + window.location.search
    if (expanded) {
      if (window.location.hash !== `#${id}`) {
        window.history.replaceState(null, '', `${base}#${id}`)
      }
    } else if (window.location.hash === `#${id}`) {
      window.history.replaceState(null, '', base)
    }
  })
}

/* ===== 阅读进度 ===== */
const readProgress = ref(0)
let rafId: number | null = null

function updateScrollState() {
  rafId = null
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  readProgress.value = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0
}

function scheduleScrollUpdate() {
  if (rafId !== null) return
  rafId = window.requestAnimationFrame(updateScrollState)
}

function bindScrollListeners() {
  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true })
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true })
}

function unbindScrollListeners() {
  window.removeEventListener('scroll', scheduleScrollUpdate)
  window.removeEventListener('resize', scheduleScrollUpdate)
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId)
    rafId = null
  }
}

/* ===== 返回项目：共享元素 drill-back 过渡 ===== */
const backHref = '/#projects'

async function onBackClick(event: MouseEvent) {
  // 中键 / Ctrl / Cmd / Shift 等交给浏览器（新标签页打开）
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return
  }
  event.preventDefault()
  await navigateWithTransition('/#projects', { slug: project.value?.slug, type: 'drill-back' })
}

/* ===== 相邻项目 ===== */
const prev = computed(() => {
  if (currentIndex.value <= 0) return undefined
  const p = projectDetails[currentIndex.value - 1]
  return p ? { slug: p.slug, title: p.title } : undefined
})

const next = computed(() => {
  if (currentIndex.value < 0 || currentIndex.value >= projectDetails.length - 1) return undefined
  const p = projectDetails[currentIndex.value + 1]
  return p ? { slug: p.slug, title: p.title } : undefined
})

/* ===== SEO / 元信息 ===== */
const SITE_URL = 'https://lai-portfolio-xi.vercel.app'

function setMetaAttr(selector: string, attr: string, value: string) {
  const el = document.querySelector(selector)
  if (el) el.setAttribute(attr, value)
}

function syncMeta() {
  if (!project.value) return
  const title = `${project.value.title} — 赖睿轩`
  const description = project.value.subtitle ?? ''
  const canonicalUrl = `${SITE_URL}${route.path === '/' ? '/' : route.path}`

  document.title = title
  if (description) {
    setMetaAttr('meta[name="description"]', 'content', description)
    setMetaAttr('meta[property="og:description"]', 'content', description)
    setMetaAttr('meta[name="twitter:description"]', 'content', description)
  }
  setMetaAttr('meta[property="og:title"]', 'content', title)
  setMetaAttr('meta[name="twitter:title"]', 'content', title)
  setMetaAttr('link[rel="canonical"]', 'href', canonicalUrl)
  setMetaAttr('meta[property="og:url"]', 'content', canonicalUrl)
}

function resetProjectState() {
  activeTab.value = 'challenges'
  overview.value = false
  openChallenges.value = firstChallengeIds()
  readProgress.value = 0
  clearHashScrollTimers()
  clearFlash()
}

/**
 * 未知项目 slug 需要进入 404 诊断页，同时保留原始路径，
 * 这样终端卡能显示真实 URL，关键词推荐（如 java / bus）也能命中。
 * 不能只写 `{ name: 'not-found' }`：catch-all 路由会丢掉 pathMatch 并退回 `/`。
 */
function notFoundLocation() {
  return {
    name: 'not-found',
    params: { pathMatch: route.path.split('/').filter(Boolean) },
    query: route.query,
    hash: route.hash,
  }
}

onMounted(() => {
  if (!project.value) {
    router.replace(notFoundLocation())
    return
  }
  resetProjectState()
  syncMeta()
  bindScrollListeners()
  window.addEventListener('hashchange', onHashChange)
  nextTick(() => {
    syncTabHooks()
    updateScrollState()
    revealHash()
  })
})

onBeforeUnmount(() => {
  unbindScrollListeners()
  window.removeEventListener('hashchange', onHashChange)
  clearHashScrollTimers()
  clearFlash()
})

watch(slug, async () => {
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId)
    rafId = null
  }
  resetProjectState()
  await nextTick()
  if (project.value) {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    syncTabHooks()
    updateScrollState()
    revealHash()
  }
})

watch(project, (val) => {
  if (!val) {
    unbindScrollListeners()
    router.replace(notFoundLocation())
    return
  }
  syncMeta()
})

watch(
  () => route.hash,
  (hash) => {
    if (hash) revealHash()
  },
)
</script>

<template>
  <article v-if="project" class="detail">
    <div class="read-progress no-print" aria-hidden="true">
      <div class="read-progress__bar" :style="{ transform: `scaleX(${readProgress})` }" />
    </div>

    <div class="detail__grid">
      <!-- 左 rail：返回 / 演练 / 源码 / 通览展开；<1080 折叠为横向 sticky 条 -->
      <aside
        ref="railRef"
        class="detail__rail detail-rail no-print"
        data-detail-rail
        aria-label="案卷操作"
      >
        <div class="detail-rail__sticky">
          <a :href="backHref" class="rail-btn" aria-label="返回项目列表" @click="onBackClick">
            <ArrowLeft :size="14" :stroke-width="2" aria-hidden="true" />
            <span>返回</span>
          </a>
          <RouterLink
            v-if="project.demoKey"
            :to="{ path: '/', query: { demo: project.demoKey } }"
            class="rail-btn"
            aria-label="现场演练该机制"
          >
            <RefreshCw :size="14" :stroke-width="2" aria-hidden="true" />
            <span>演练</span>
          </RouterLink>
          <a
            v-if="project.github"
            :href="project.github"
            target="_blank"
            rel="noopener noreferrer"
            class="rail-btn"
            aria-label="查看 GitHub 源码（新窗口）"
          >
            <span>源码</span>
            <ArrowUpRight :size="14" :stroke-width="2" aria-hidden="true" />
          </a>
          <button
            type="button"
            class="rail-btn rail-btn--overview"
            :aria-pressed="overview ? 'true' : 'false'"
            data-overview-toggle
            @click="toggleOverview"
          >
            <LayoutGrid :size="14" :stroke-width="2" aria-hidden="true" />
            <span>通览展开</span>
          </button>
        </div>
      </aside>

      <div class="detail__main" data-detail-main>
        <!-- 10s 裁决卡：CASE + 标题 + 副标题 + 3 条约束 ｜ 主图 + 胶片带 -->
        <section class="verdict" data-verdict-card aria-labelledby="detail-title">
          <div class="verdict__body">
            <p class="verdict__meta mono">
              <span v-if="project.caseCode" class="verdict__case">{{ project.caseCode }}</span>
              <span class="verdict__date">{{ project.date }}</span>
            </p>
            <h1 id="detail-title" class="verdict__title">{{ project.title }}</h1>
            <p v-if="project.subtitle" class="verdict__subtitle">{{ project.subtitle }}</p>
            <ul
              v-if="project.constraints?.length"
              class="verdict__constraints"
              aria-label="三条约束"
            >
              <li
                v-for="(constraint, index) in project.constraints"
                :key="constraint.label"
                class="verdict__constraint"
                :class="`verdict__constraint--${index}`"
              >
                <span class="verdict__constraint-label mono">{{ constraint.label }}</span>
                <span class="verdict__constraint-text">{{ constraint.text }}</span>
              </li>
            </ul>
          </div>
          <div class="verdict__media">
            <ProjectCover
              :cover="project.cover"
              :title="project.title"
              :caption="project.coverCaption"
              variant="detail"
              fig-index="01"
              :eager="true"
              :vt-slug="project.slug"
              :gallery="unifiedGallery"
              :lightbox-index="0"
            />
          </div>
        </section>

        <!-- 4 视窗 Tabs -->
        <div class="detail__toolbar">
          <div ref="tabsRef" class="detail__tabs no-print" @click="onTabsClick">
            <SlidingPill
              :model-value="activeTab"
              :items="tabItems"
              aria-label="案卷视窗"
              role="tablist"
              panel-prefix="detail-pane-"
              size="md"
              tone="ink"
              @update:model-value="onSelectTab"
            />
          </div>
        </div>

        <div class="detail__panes">
          <section
            id="detail-pane-challenges"
            v-show="isPaneVisible('challenges')"
            class="detail__pane"
            role="tabpanel"
            aria-labelledby="detail-tab-challenges"
            data-detail-pane="challenges"
            tabindex="0"
          >
            <h2 class="sr-only">核心难点</h2>
            <div class="detail__challenges" @click="onChallengeAreaClick">
              <ChallengeAccordion
                v-if="project.challenges?.length"
                v-model="openChallenges"
                :challenges="project.challenges"
                :auto-scroll="false"
              />
            </div>
          </section>

          <section
            id="detail-pane-blueprints"
            v-show="isPaneVisible('blueprints')"
            class="detail__pane"
            role="tabpanel"
            aria-labelledby="detail-tab-blueprints"
            data-detail-pane="blueprints"
            tabindex="0"
          >
            <h2 class="sr-only">源码蓝图</h2>
            <div class="detail__blueprints">
              <CodeBlueprint
                v-for="(blueprint, index) in project.codeBlueprints ?? []"
                :key="`${blueprint.filename}-${index}`"
                :blueprint="blueprint"
                :index="index + 1"
              />
            </div>
          </section>

          <section
            id="detail-pane-architecture"
            v-show="isPaneVisible('architecture')"
            class="detail__pane"
            role="tabpanel"
            aria-labelledby="detail-tab-architecture"
            data-detail-pane="architecture"
            tabindex="0"
          >
            <ArchitectureDiagram
              v-if="project.architecture"
              :architecture="project.architecture"
              :project-title="project.title"
              :active="isPaneVisible('architecture')"
            />
            <h2 v-else class="sr-only">分层架构</h2>
          </section>

          <section
            id="detail-pane-interview"
            v-show="isPaneVisible('interview')"
            class="detail__pane"
            role="tabpanel"
            aria-labelledby="detail-tab-interview"
            data-detail-pane="interview"
            tabindex="0"
          >
            <h2 class="sr-only">面试追问</h2>
            <InterviewDrawer v-if="project.interviewQas?.length" :qas="project.interviewQas" />
          </section>
        </div>

        <!-- 通览展开时附在四视窗之后；默认不渲染高度，打印强制显示 -->
        <div
          v-if="project.outroHtml"
          v-show="overview"
          class="detail__outro"
          data-detail-outro
        >
          <MarkdownContent :html="project.outroHtml" />
        </div>

        <nav v-if="prev || next" class="article__nav no-print" aria-label="相邻项目">
          <RouterLink
            v-if="prev"
            :to="`/projects/${prev.slug}`"
            class="article__nav-card surface-card plain-link"
          >
            <span class="article__nav-lbl">
              <ArrowLeft :size="13" :stroke-width="2" aria-hidden="true" />
              <span>上一篇</span>
            </span>
            <span class="article__nav-title">{{ prev.title }}</span>
          </RouterLink>
          <span v-else />
          <RouterLink
            v-if="next"
            :to="`/projects/${next.slug}`"
            class="article__nav-card article__nav-card--right surface-card plain-link"
          >
            <span class="article__nav-lbl">
              <span>下一篇</span>
              <ArrowRight :size="13" :stroke-width="2" aria-hidden="true" />
            </span>
            <span class="article__nav-title">{{ next.title }}</span>
          </RouterLink>
        </nav>
      </div>
    </div>
  </article>
</template>

<style scoped>
.read-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  z-index: 120;
  pointer-events: none;
}

.read-progress__bar {
  width: 100%;
  height: 100%;
  background-color: var(--color-accent);
  transform-origin: left center;
  transform: scaleX(0);
  transition: transform 80ms linear;
  will-change: transform;
}

/* ===== 双栏骨架 ===== */
.detail {
  width: 100%;
  max-width: 1180px;
  margin: 0 auto;
  padding: var(--space-5) var(--space-6) var(--space-10);
}

.detail__grid {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 28px;
  align-items: start;
}

/* ===== 左 rail ===== */
.detail__rail {
  position: sticky;
  top: calc(4rem + var(--space-5));
  align-self: start;
  min-width: 0;
}

.detail-rail__sticky {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.rail-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 2.25rem;
  padding: 0 10px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font: inherit;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  -webkit-appearance: none;
  appearance: none;
  transition:
    border-color var(--transition-fast),
    background-color var(--transition-fast),
    color var(--transition-fast);
}

.rail-btn:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text-primary);
  background-color: var(--color-surface);
}

.rail-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

.rail-btn svg {
  flex-shrink: 0;
}

.rail-btn--overview[aria-pressed='true'] {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.rail-btn--overview[aria-pressed='true']:hover {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

/* ===== 主栏 ===== */
.detail__main {
  min-width: 0;
}

/* ===== 10s 裁决卡 ===== */
.verdict {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(300px, 360px);
  gap: 24px;
  align-items: start;
  padding: 18px 20px;
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card, 0 10px 30px -18px rgba(25, 24, 21, 0.35));
}

.verdict__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.verdict__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  margin: 0;
  font-size: 10.5px;
  letter-spacing: 0.08em;
  color: var(--color-text-muted);
}

.verdict__case {
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.verdict__title {
  margin: 7px 0 6px;
  font-size: clamp(1.375rem, 2.1vw, 1.75rem);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.22;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

.verdict__subtitle {
  margin: 0;
  font-size: var(--text-sm);
  line-height: 1.6;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.verdict__constraints {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.verdict__constraint {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  max-width: 100%;
  padding: 4px 9px;
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  background-color: var(--color-surface);
  font-size: var(--text-xs);
  line-height: 1.5;
  color: var(--color-text-primary);
}

.verdict__constraint-label {
  flex-shrink: 0;
  font-size: 10px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.04em;
}

.verdict__constraint--0 .verdict__constraint-label {
  color: var(--color-danger);
}

.verdict__constraint--1 .verdict__constraint-label {
  color: var(--color-text-primary);
}

.verdict__constraint--2 .verdict__constraint-label {
  color: var(--color-accent);
}

.verdict__constraint-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.verdict__media {
  min-width: 0;
}

/* ===== 视窗 Tabs ===== */
.detail__toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  margin: 16px 0 12px;
}

.detail__tabs {
  flex: 0 1 auto;
  min-width: 0;
  max-width: 100%;
}

.detail__panes {
  min-width: 0;
}

.detail__pane {
  min-width: 0;
}

.detail__pane:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 6px;
  border-radius: var(--radius-sm);
}

.detail__challenges {
  min-width: 0;
}

.detail__blueprints {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.detail__outro {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--color-border);
}

.detail__outro :deep(.prose > :first-child) {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

/* ===== 相邻项目 ===== */
.article__nav {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: 20px;
}

.article__nav-card {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  padding: 12px 16px;
  transition:
    border-color var(--transition-fast),
    transform var(--transition-fast),
    box-shadow var(--transition-fast);
}

.article__nav-card:hover {
  border-color: var(--color-accent-border);
  transform: translateY(-1px);
  box-shadow: var(--shadow-card-hover, 0 12px 30px -18px rgba(25, 24, 21, 0.35));
}

.article__nav-card--right {
  align-items: flex-end;
  text-align: right;
}

.article__nav-lbl {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-accent);
}

.article__nav-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

/* ===== <1080：rail 折叠为横向 sticky 条 ===== */
@media (max-width: 1079px) {
  .detail {
    padding: var(--space-4) var(--space-5) var(--space-10);
  }

  .detail__grid {
    display: block;
  }

  .detail__rail {
    position: sticky;
    top: 4rem;
    z-index: 30;
    margin: 0 calc(var(--space-5) * -1) var(--space-4);
    padding: 8px var(--space-5);
    background-color: var(--color-bg);
    border-bottom: 1px solid var(--color-border);
  }

  .detail-rail__sticky {
    flex-direction: row;
    align-items: center;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }

  .detail-rail__sticky::-webkit-scrollbar {
    display: none;
  }

  .rail-btn {
    flex: 0 0 auto;
    width: auto;
    height: 2rem;
    padding: 0 10px;
  }

  .detail__toolbar {
    margin-top: 12px;
  }
}

/* ===== <860：裁决卡改单列 ===== */
@media (max-width: 860px) {
  .verdict {
    grid-template-columns: 1fr;
    gap: 14px;
    padding: 16px;
  }
}

@media (max-width: 640px) {
  .detail {
    padding: var(--space-3) var(--space-4) var(--space-10);
  }

  .detail__rail {
    margin: 0 calc(var(--space-4) * -1) var(--space-3);
    padding: 8px var(--space-4);
  }

  .verdict {
    padding: 14px;
  }

  .verdict__title {
    font-size: 1.5rem;
  }

  .detail__toolbar {
    margin: 12px 0 10px;
  }

  /* 375 宽：收窄 pill 内边距与字号，让 4 个视窗同屏可点（不改 SlidingPill 本体） */
  .detail__tabs :deep(.sliding-pill) {
    --pill-pad-x: 8px;
    --pill-font-size: 0.75rem;
  }

  .article__nav {
    grid-template-columns: 1fr;
  }

  .article__nav-card--right {
    align-items: flex-start;
    text-align: left;
  }
}

@media (prefers-reduced-motion: reduce) {
  .read-progress__bar,
  .rail-btn,
  .article__nav-card {
    transition: none;
  }

  .article__nav-card:hover {
    transform: none;
  }
}

@media print {
  .read-progress,
  .detail__rail,
  .detail__toolbar,
  .detail__tabs,
  .article__nav {
    display: none !important;
  }

  .detail {
    max-width: none !important;
    padding: 0 !important;
  }

  .detail__grid {
    display: block !important;
  }

  .detail__main {
    max-width: none !important;
  }

  .verdict {
    display: grid !important;
    grid-template-columns: minmax(0, 1fr) 220px !important;
    gap: 14px !important;
    padding: 10px 12px !important;
    background: #fff !important;
    border: 1px solid #d4d4d4 !important;
    box-shadow: none !important;
    break-inside: avoid;
  }

  .verdict__title {
    font-size: 18px !important;
  }

  .verdict__constraint {
    background: #f3f4f6 !important;
    border-color: #d1d5db !important;
  }

  .detail__pane {
    display: block !important;
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid #d4d4d4;
  }

  .detail__pane[data-detail-pane='challenges'] {
    margin-top: 8px;
    padding-top: 0;
    border-top: 0;
  }

  .detail__outro {
    display: block !important;
    margin-top: 12px;
    padding-top: 8px;
  }

  .detail__blueprints {
    gap: 10px;
  }

  .article__nav-card {
    box-shadow: none !important;
  }
}
</style>
