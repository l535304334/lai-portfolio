<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, ArrowUpRight, RefreshCw } from 'lucide-vue-next'
import { projectDetails } from 'virtual:project-detail'
import ProjectCover from '@/components/project/ProjectCover.vue'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import ChallengeAccordion from '@/components/project/ChallengeAccordion.vue'
import ArchitectureDiagram from '@/components/project/ArchitectureDiagram.vue'
import CodeBlueprint from '@/components/project/CodeBlueprint.vue'
import InterviewDrawer from '@/components/project/InterviewDrawer.vue'
import { useViewTransition } from '@/composables/useViewTransition'

const route = useRoute()
const router = useRouter()
const { navigateWithTransition } = useViewTransition()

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

const tocItems = computed(() => {
  if (!project.value) return []
  const items: Array<{ id: string; no: string; label: string }> = [
    { id: 'overview', no: '01', label: '工程概览' },
  ]
  if (project.value.challenges?.length) {
    items.push({ id: 'details', no: '02', label: '核心难点' })
  }
  if (project.value.codeBlueprints?.length) {
    items.push({ id: 'blueprints', no: '03', label: '机制蓝图' })
  }
  if (project.value.interviewQas?.length) {
    items.push({ id: 'interview', no: '04', label: '面试追问' })
  }
  if (unifiedGallery.value.length) {
    items.push({ id: 'gallery', no: '05', label: '图版证据' })
  }
  if (project.value.architecture) {
    items.push({ id: 'architecture', no: '06', label: '系统分层' })
  }
  return items
})

/* ===== 难点折叠状态 ===== */
const openChallenges = ref<string[]>([])

function firstChallengeIds(): string[] {
  const list = project.value?.challenges ?? []
  const first = list[0]
  const ids = first ? [first.id] : []
  // 直接打开 #challenge-N 时，父组件重置状态后仍保留该难点展开
  if (typeof window !== 'undefined') {
    let hashId = window.location.hash.replace(/^#/, '')
    try {
      hashId = decodeURIComponent(hashId)
    } catch {
      // 保留原始 hash 尝试匹配
    }
    if (hashId && list.some((challenge) => challenge.id === hashId) && !ids.includes(hashId)) {
      ids.push(hashId)
    }
  }
  return ids
}

const allOpen = computed(() => {
  const list = project.value?.challenges ?? []
  return list.length > 0 && list.every((challenge) => openChallenges.value.includes(challenge.id))
})

function toggleAll() {
  const list = project.value?.challenges ?? []
  if (!list.length) return
  openChallenges.value = allOpen.value ? [] : list.map((challenge) => challenge.id)
}

/* ===== 滚动进度 / 目录高亮 ===== */
const readProgress = ref(0)
const activeSection = ref('overview')
let rafId: number | null = null

function updateScrollState() {
  rafId = null
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  readProgress.value = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0

  const items = tocItems.value
  if (!items.length) return

  const nearBottom =
    docHeight > 0 && scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 24
  if (nearBottom) {
    const last = items[items.length - 1]
    if (last) activeSection.value = last.id
    return
  }

  let current = items[0]?.id ?? 'overview'
  const offset = 140
  for (const item of items) {
    const el = document.getElementById(item.id)
    if (!el) continue
    if (el.getBoundingClientRect().top <= offset) {
      current = item.id
    }
  }
  activeSection.value = current
}

function scheduleScrollUpdate() {
  if (rafId !== null) return
  rafId = window.requestAnimationFrame(updateScrollState)
}

function onTocClick(id: string) {
  activeSection.value = id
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
  openChallenges.value = firstChallengeIds()
  readProgress.value = 0
  activeSection.value = 'overview'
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
  nextTick(updateScrollState)
})

onBeforeUnmount(() => {
  unbindScrollListeners()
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
    updateScrollState()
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
</script>

<template>
  <article v-if="project" class="detail">
    <div class="read-progress no-print" aria-hidden="true">
      <div class="read-progress__bar" :style="{ transform: `scaleX(${readProgress})` }" />
    </div>

    <div class="detail__grid">
      <!-- 左 rail：标题 / 3 metrics / 目录+进度 / 操作；<1080 折叠为顶部紧凑栏 -->
      <aside class="detail__rail detail-rail no-print" aria-label="项目导航">
        <div class="detail-rail__sticky">
          <p class="detail-rail__title">{{ project.title }}</p>

          <dl v-if="project.metrics?.length" class="detail-rail__metrics" aria-label="核心亮点">
            <div v-for="m in project.metrics" :key="m.label" class="metric-card">
              <dt class="metric-card__lbl">{{ m.label }}</dt>
              <dd class="metric-card__val">{{ m.value }}</dd>
            </div>
          </dl>

          <nav class="detail-rail__toc" aria-label="页内跳转">
            <p class="detail-rail__label mono">目录</p>
            <div class="rail-toc-wrap">
              <div class="rail-progress" aria-hidden="true">
                <div
                  class="rail-progress__bar"
                  :style="{ transform: `scaleY(${readProgress})` }"
                />
              </div>
              <ul class="rail-toc">
                <li v-for="item in tocItems" :key="item.id">
                  <a
                    :href="`#${item.id}`"
                    class="rail-toc__link"
                    :class="{ 'is-active': activeSection === item.id }"
                    :aria-current="activeSection === item.id ? 'location' : undefined"
                    @click="onTocClick(item.id)"
                  >
                    <span class="rail-toc__index mono">{{ item.no }}</span>
                    <span class="rail-toc__label">{{ item.label }}</span>
                  </a>
                </li>
              </ul>
            </div>
          </nav>

          <div class="detail-rail__actions">
            <a
              :href="backHref"
              class="btn btn--secondary detail-rail__action detail-rail__back"
              @click="onBackClick"
            >
              <ArrowLeft :size="14" :stroke-width="2" aria-hidden="true" />
              <span>返回实证台</span>
            </a>
            <RouterLink
              v-if="project.demoKey"
              :to="{ path: '/', query: { demo: project.demoKey } }"
              class="btn btn--secondary detail-rail__action detail-rail__demo"
            >
              <RefreshCw :size="14" :stroke-width="2" aria-hidden="true" />
              <span>现场演练该机制</span>
            </RouterLink>
            <a
              v-if="project.github"
              :href="project.github"
              target="_blank"
              rel="noopener noreferrer"
              class="btn btn--secondary detail-rail__action"
            >
              <span>查看 GitHub 源码</span>
              <ArrowUpRight :size="14" :stroke-width="2" aria-hidden="true" />
            </a>
            <button
              v-if="project.challenges?.length"
              type="button"
              class="btn btn--secondary detail-rail__action detail-rail__toggle"
              :aria-pressed="allOpen ? 'true' : 'false'"
              @click="toggleAll"
            >
              {{ allOpen ? '收起仅看结论' : '展开全部难点' }}
            </button>
          </div>
        </div>
      </aside>

      <!-- 右栏：案卷头 → 工程概览 → 核心难点 → 机制蓝图 → 面试追问 → 图版证据 → 系统分层 -->
      <div class="detail__main">
        <header class="detail__head">
          <div class="detail__meta">
            <span v-if="project.caseCode" class="detail__case mono">{{ project.caseCode }}</span>
            <span v-if="project.caseCode" class="detail__case-sep mono" aria-hidden="true">//</span>
            <span class="detail__date mono">{{ project.date }}</span>
            <ul v-if="project.tags.length" class="detail__tags mono" aria-label="技术标签">
              <li v-for="tag in project.tags" :key="tag" class="detail__tag">{{ tag }}</li>
            </ul>
          </div>
          <h1 class="detail__title">{{ project.title }}</h1>
          <p v-if="project.subtitle" class="detail__subtitle">{{ project.subtitle }}</p>
          <div v-if="project.constraints?.length" class="detail__constraints">
            <p class="detail__constraints-label mono">15 秒约束速览</p>
            <dl class="constraint-strip" aria-label="15 秒约束速览">
              <div
                v-for="constraint in project.constraints"
                :key="constraint.label"
                class="constraint-strip__item"
              >
                <dt class="constraint-strip__label mono">{{ constraint.label }}</dt>
                <dd class="constraint-strip__text">{{ constraint.text }}</dd>
              </div>
            </dl>
          </div>
        </header>

        <section
          id="overview"
          class="detail__section detail__section--first"
          aria-label="工程概览"
        >
          <h2 class="section-title detail__section-title">工程概览</h2>
          <div v-if="project.challenges?.length" class="detail__intro">
            <MarkdownContent :html="project.introHtml" />
          </div>
          <MarkdownContent v-else :html="project.html" />
        </section>

        <section
          v-if="project.challenges?.length"
          id="details"
          class="detail__section detail__details"
          aria-label="核心难点"
        >
          <h2 class="section-title detail__section-title">核心难点</h2>
          <ChallengeAccordion v-model="openChallenges" :challenges="project.challenges" />
          <div v-if="project.outroHtml" class="detail__outro">
            <MarkdownContent :html="project.outroHtml" />
          </div>
        </section>

        <section
          v-if="project.codeBlueprints?.length"
          id="blueprints"
          class="detail__section"
          aria-label="机制蓝图"
        >
          <h2 class="section-title detail__section-title">机制蓝图</h2>
          <div class="detail__blueprints">
            <CodeBlueprint
              v-for="(blueprint, index) in project.codeBlueprints"
              :key="`${blueprint.filename}-${index}`"
              :blueprint="blueprint"
              :index="index + 1"
            />
          </div>
        </section>

        <section
          v-if="project.interviewQas?.length"
          id="interview"
          class="detail__section"
          aria-label="面试追问"
        >
          <h2 class="section-title detail__section-title">面试追问</h2>
          <InterviewDrawer :qas="project.interviewQas" />
        </section>

        <section v-if="unifiedGallery.length" id="gallery" class="detail__section detail__gallery">
          <h2 class="section-title detail__section-title">图版证据</h2>
          <ProjectCover
            :cover="unifiedGallery[0]?.src"
            :title="project.title"
            :caption="unifiedGallery[0]?.caption"
            variant="detail"
            fig-index="01"
            :eager="true"
            :vt-slug="project.slug"
            :gallery="unifiedGallery"
            :lightbox-index="0"
          />
        </section>

        <ArchitectureDiagram
          v-if="project.architecture"
          :architecture="project.architecture"
          :project-title="project.title"
        />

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
  padding: var(--space-8) var(--space-6) var(--space-16);
}

.detail__grid {
  display: grid;
  grid-template-columns: 210px minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
}

.detail__rail {
  position: sticky;
  top: calc(4rem + var(--space-5));
  align-self: start;
  min-width: 0;
  max-height: calc(100vh - 4rem - var(--space-5) - var(--space-4));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 4px;
  margin: -4px;
  scrollbar-width: thin;
}

.detail-rail__sticky {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}

.detail-rail__title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.detail-rail__metrics {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.metric-card {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background-color: var(--color-card);
  border: 1px solid var(--color-border);
  transition: border-color var(--transition-fast);
}

.metric-card:hover {
  border-color: var(--color-border-strong);
}

.metric-card__lbl {
  font-size: 10.5px;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
  margin-bottom: 3px;
  line-height: 1.4;
}

.metric-card__val {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.detail-rail__label {
  font-size: 10.5px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
  margin-bottom: 8px;
}

.rail-toc-wrap {
  position: relative;
  padding-left: 10px;
}

.rail-progress {
  position: absolute;
  left: 0;
  top: 2px;
  bottom: 2px;
  width: 2px;
  border-radius: 2px;
  background-color: var(--color-border);
  overflow: hidden;
}

.rail-progress__bar {
  width: 100%;
  height: 100%;
  background-color: var(--color-accent);
  transform-origin: top center;
  transform: scaleY(0);
  transition: transform 100ms linear;
  will-change: transform;
}

.rail-toc {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.rail-toc__link {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 5px 8px;
  border-radius: var(--radius-xs);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.45;
  color: var(--color-text-secondary);
  text-decoration: none;
  transition:
    color var(--transition-fast),
    background-color var(--transition-fast);
}

.rail-toc__link:hover {
  color: var(--color-text-primary);
  background-color: var(--color-surface);
}

.rail-toc__link.is-active {
  color: var(--color-accent);
  background-color: var(--color-accent-subtle);
  font-weight: var(--font-weight-semibold);
}

.rail-toc__index {
  flex-shrink: 0;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--color-text-muted);
}

.rail-toc__link.is-active .rail-toc__index {
  color: var(--color-accent);
}

.detail-rail__actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.detail-rail__action {
  width: 100%;
  height: 2.25rem;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
}

/* ===== 右栏内容 ===== */
.detail__main {
  min-width: 0;
  max-width: 860px;
}

.detail__head {
  margin-bottom: var(--space-6);
  padding-bottom: var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.detail__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.detail__case {
  font-size: 11px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.08em;
  color: var(--color-accent);
}

.detail__case-sep {
  font-size: 11px;
  color: var(--color-text-muted);
}

.detail__date {
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
}

.detail__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.detail__tag {
  font-size: 11px;
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 5px;
  padding: 2px 8px;
}

.detail__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.02em;
  line-height: 1.25;
  margin-bottom: var(--space-2);
  overflow-wrap: anywhere;
}

.detail__subtitle {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  overflow-wrap: anywhere;
}

.detail__constraints {
  margin-top: var(--space-5);
}

.detail__constraints-label {
  margin-bottom: 8px;
  font-size: 10px;
  font-weight: var(--font-weight-medium);
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}

.constraint-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr));
  gap: 8px;
}

.constraint-strip__item {
  min-width: 0;
  padding: 8px 10px;
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
}

.constraint-strip__item:first-child {
  border-left-color: var(--color-danger);
}

.constraint-strip__item:nth-child(2) {
  border-left-color: var(--color-accent);
}

.constraint-strip__item:nth-child(3) {
  border-left-color: var(--color-ink);
}

.constraint-strip__label {
  margin-bottom: 3px;
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--color-text-muted);
}

.constraint-strip__text {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  line-height: 1.5;
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

/* ===== 正文分节 ===== */
.detail__section {
  min-width: 0;
  margin-top: var(--space-10);
  padding-top: var(--space-8);
  border-top: 1px solid var(--color-border);
  scroll-margin-top: 5.5rem;
}

.detail__section--first {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

.detail__section-title {
  margin-bottom: var(--space-5);
}

.detail__blueprints {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.detail__intro {
  margin-bottom: var(--space-5);
}

.detail__outro {
  margin-top: var(--space-8);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
}

/* ===== 相邻项目 ===== */
.article__nav {
  margin-top: var(--space-8);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.article__nav-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: var(--space-4) var(--space-5);
  transition:
    border-color var(--transition-fast),
    transform var(--transition-fast),
    box-shadow var(--transition-fast);
}

.article__nav-card:hover {
  border-color: var(--color-accent-border);
  transform: translateY(-1px);
  box-shadow: var(--shadow-card-hover);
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
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

.article__nav-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  overflow-wrap: anywhere;
}

/* ===== <1080：rail 折叠为顶部紧凑栏 ===== */
@media (max-width: 1079px) {
  .detail {
    padding: var(--space-5) var(--space-5) var(--space-12);
  }

  .detail__grid {
    display: block;
  }

  .detail__rail {
    position: static;
    max-height: none;
    overflow: visible;
    margin: 0 0 var(--space-6);
    padding: 12px;
    background-color: var(--color-card);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
  }

  .detail-rail__sticky {
    gap: var(--space-3);
  }

  .detail-rail__title {
    display: none;
  }

  .detail-rail__metrics {
    flex-direction: row;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }

  .detail-rail__metrics::-webkit-scrollbar {
    display: none;
  }

  .detail-rail__metrics .metric-card {
    flex: 1 0 auto;
    min-width: 148px;
    max-width: 240px;
    padding: 8px 10px;
  }

  .detail-rail__label {
    display: none;
  }

  .rail-toc-wrap {
    padding-left: 0;
  }

  .rail-progress {
    display: none;
  }

  .rail-toc {
    flex-direction: row;
    gap: 6px;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }

  .rail-toc::-webkit-scrollbar {
    display: none;
  }

  .rail-toc__link {
    flex: 0 0 auto;
    align-items: center;
    padding: 5px 10px;
    white-space: nowrap;
    border-radius: 9999px;
    background-color: var(--color-surface);
    border: 1px solid var(--color-border);
  }

  .rail-toc__link.is-active {
    border-color: var(--color-accent-border);
  }

  .detail-rail__actions {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px;
  }

  .detail-rail__action {
    flex: 1 1 auto;
    width: auto;
  }

  .detail__main {
    max-width: none;
  }
}

@media (max-width: 640px) {
  .detail {
    padding: var(--space-4) var(--space-4) var(--space-12);
  }

  .detail__title {
    font-size: 1.5rem;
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
  .rail-progress__bar,
  .rail-toc__link,
  .metric-card,
  .article__nav-card {
    transition: none;
  }
}

@media print {
  .read-progress,
  .detail__rail {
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

  .detail__head,
  .detail__gallery {
    border-color: #d4d4d4 !important;
  }
}
</style>
