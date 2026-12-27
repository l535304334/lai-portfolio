<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-vue-next'
import { projectDetails } from 'virtual:project-detail'
import ProjectCover from '@/components/project/ProjectCover.vue'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import ArchitectureDiagram from '@/components/project/ArchitectureDiagram.vue'

const route = useRoute()
const router = useRouter()

const slug = computed(() => String(route.params.slug))
const currentIndex = computed(() => projectDetails.findIndex((p) => p.slug === slug.value))
const project = computed(() =>
  currentIndex.value >= 0 ? projectDetails[currentIndex.value] ?? null : null,
)

const tocItems = computed(() => {
  if (!project.value) return []
  const items: Array<{ id: string; label: string }> = [{ id: 'details', label: '核心难点' }]
  if (project.value.gallery?.length) items.push({ id: 'gallery', label: '补充图表' })
  if (project.value.architecture) items.push({ id: 'architecture', label: '系统分层' })
  return items
})

const readProgress = ref(0)
const activeSection = ref('details')
let rafId: number | null = null

function updateScrollState() {
  rafId = null
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  readProgress.value = docHeight > 0 ? Math.min(1, Math.max(0, scrollTop / docHeight)) : 0

  const items = tocItems.value
  if (!items.length) return

  const nearBottom = docHeight > 0 && scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 24
  if (nearBottom) {
    const last = items[items.length - 1]
    if (last) activeSection.value = last.id
    return
  }

  let current = items[0]?.id ?? 'details'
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

onMounted(() => {
  if (!project.value) {
    router.replace({ name: 'not-found' })
    return
  }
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
  readProgress.value = 0
  activeSection.value = 'details'
  await nextTick()
  if (project.value) {
    updateScrollState()
  }
})

watch(project, (val) => {
  if (!val) {
    unbindScrollListeners()
    router.replace({ name: 'not-found' })
    return
  }
  syncMeta()
})
</script>

<template>
  <article v-if="project" class="article container container--article">
    <div class="read-progress no-print" aria-hidden="true">
      <div
        class="read-progress__bar"
        :style="{ transform: `scaleX(${readProgress})` }"
      />
    </div>

    <div class="article__back no-print">
      <RouterLink to="/#projects" class="btn btn--secondary article__back-btn">
        <ArrowLeft :size="14" :stroke-width="2" aria-hidden="true" />
        <span>返回项目</span>
      </RouterLink>
      <a
        v-if="project.github"
        :href="project.github"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn--secondary article__back-btn"
      >
        <span>GitHub 源码</span>
        <ArrowUpRight :size="14" :stroke-width="2" aria-hidden="true" />
      </a>
    </div>

    <div class="article__sheet surface-card">
      <header class="article__head">
        <div class="article__meta">
          <span class="article__date mono">{{ project.date }}</span>
          <ul v-if="project.tags.length" class="article__tags mono" aria-label="技术标签">
            <li v-for="tag in project.tags" :key="tag" class="article__tag">{{ tag }}</li>
          </ul>
        </div>
        <h1 class="article__title">{{ project.title }}</h1>
        <p v-if="project.subtitle" class="article__sub">{{ project.subtitle }}</p>

        <dl v-if="project.metrics?.length" class="metric-strip" aria-label="核心亮点">
          <div v-for="m in project.metrics" :key="m.label" class="metric-card">
            <dt class="metric-card__lbl">{{ m.label }}</dt>
            <dd class="metric-card__val">{{ m.value }}</dd>
          </div>
        </dl>
      </header>

      <nav class="article__toc no-print" aria-label="页内跳转">
        <a
          v-for="item in tocItems"
          :key="item.id"
          :href="`#${item.id}`"
          class="article__toc-link plain-link"
          :class="{ 'article__toc-link--active': activeSection === item.id }"
          :aria-current="activeSection === item.id ? 'location' : undefined"
          @click="onTocClick(item.id)"
        >
          {{ item.label }}
        </a>
      </nav>

      <ProjectCover
        v-if="project.cover"
        :cover="project.cover"
        :title="project.title"
        :caption="project.coverCaption"
        variant="detail"
        fig-index="01"
        :eager="true"
      />

      <div id="details" class="article__prose-wrap">
        <MarkdownContent :html="project.html" />
      </div>

      <section v-if="project.gallery?.length" id="gallery" class="article__gallery">
        <h2 class="section-title">补充图表与截图</h2>
        <ProjectCover
          v-for="(item, idx) in project.gallery"
          :key="item.src"
          :cover="item.src"
          :title="project.title"
          :caption="item.caption"
          variant="detail"
          :fig-index="String(idx + 2).padStart(2, '0')"
          :eager="false"
        />
      </section>

      <ArchitectureDiagram
        v-if="project.architecture"
        :architecture="project.architecture"
        :project-title="project.title"
      />
    </div>

    <nav v-if="prev || next" class="article__nav no-print" aria-label="相邻项目">
      <RouterLink v-if="prev" :to="`/projects/${prev.slug}`" class="article__nav-card surface-card plain-link">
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

.article__back {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-5);
}

.article__back-btn {
  height: 2.125rem;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
}

.article__sheet {
  padding: var(--space-8);
}

.article__head {
  margin-bottom: var(--space-6);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.article__meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-4);
}

.article__date {
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
}

.article__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.article__tag {
  font-size: 11px;
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 5px;
  padding: 2px 8px;
}

.article__title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.02em;
  margin-bottom: var(--space-2);
}

.article__sub {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.metric-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.metric-card {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border-strong);
}

.metric-card__lbl {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-bottom: 3px;
}

.metric-card__val {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.4;
}

.article__toc {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: var(--space-4);
}

.article__toc-link {
  padding: 4px 12px;
  border-radius: 9999px;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  transition: border-color var(--transition-fast), color var(--transition-fast), background-color var(--transition-fast);
}

.article__toc-link:hover,
.article__toc-link--active {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
}

.article__toc-link--active {
  font-weight: var(--font-weight-semibold);
}

.article__prose-wrap {
  scroll-margin-top: 5rem;
}

.article__gallery {
  scroll-margin-top: 5rem;
  margin-top: var(--space-10);
  padding-top: var(--space-8);
  border-top: 1px solid var(--color-border);
}

.article__gallery .section-title {
  margin-bottom: var(--space-4);
}

.article__nav {
  margin-top: var(--space-6);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.article__nav-card {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-4) var(--space-5);
  transition: border-color var(--transition-fast), transform var(--transition-fast), box-shadow var(--transition-fast);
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
}

@media (max-width: 768px) {
  .article__sheet {
    padding: var(--space-6);
  }
}

@media (max-width: 600px) {
  .article__sheet {
    padding: var(--space-5);
  }

  .article__title {
    font-size: 1.5rem;
  }

  .metric-strip {
    grid-template-columns: 1fr;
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
  .article__toc-link,
  .article__nav-card {
    transition: none;
  }
}

@media print {
  .read-progress {
    display: none !important;
  }

  .article__sheet {
    padding: 0 !important;
  }
}
</style>
