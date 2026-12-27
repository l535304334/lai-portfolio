<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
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

function syncMeta() {
  if (!project.value) return
  document.title = `${project.value.title} — 赖睿轩`
  const tag = document.querySelector('meta[name="description"]')
  if (tag && project.value.subtitle) {
    tag.setAttribute('content', project.value.subtitle)
  }
}

onMounted(() => {
  if (!project.value) {
    router.replace({ name: 'not-found' })
    return
  }
  syncMeta()
})

watch(project, (val) => {
  if (!val) {
    router.replace({ name: 'not-found' })
    return
  }
  syncMeta()
})
</script>

<template>
  <article v-if="project" class="article container container--article">
    <div class="article__back">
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

      <nav class="article__toc" aria-label="页内跳转">
        <a href="#details" class="article__toc-link plain-link">核心难点</a>
        <a v-if="project.gallery?.length" href="#gallery" class="article__toc-link plain-link">补充图表</a>
        <a v-if="project.architecture" href="#architecture" class="article__toc-link plain-link">系统分层</a>
      </nav>

      <ProjectCover
        v-if="project.cover"
        :cover="project.cover"
        :title="project.title"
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

    <nav v-if="prev || next" class="article__nav" aria-label="相邻项目">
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
.article__back {
  display: flex;
  align-items: center;
  justify-content: space-between;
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
  padding: 2px 10px;
  border-radius: 9999px;
  background-color: var(--color-accent-subtle);
  border: 1px solid var(--color-accent-border);
  color: var(--color-accent);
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
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--color-accent);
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

.article__toc-link:hover {
  border-color: var(--color-accent-border);
  background-color: var(--color-accent-subtle);
  color: var(--color-accent);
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

@media (max-width: 600px) {
  .article__sheet {
    padding: var(--space-5);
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
</style>
