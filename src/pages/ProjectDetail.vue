<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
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
  <article v-if="project" class="article container">
    <div class="article__back">
      <RouterLink to="/#projects" class="plain-link muted">← 返回项目</RouterLink>
    </div>

    <header class="article__head">
      <h1 class="article__title">{{ project.title }}</h1>
      <p v-if="project.subtitle" class="article__sub">{{ project.subtitle }}</p>
      <div class="article__meta mono">
        <span>{{ project.date }}</span>
        <template v-if="project.github">
          <span aria-hidden="true">·</span>
          <a :href="project.github" target="_blank" rel="noopener noreferrer">GitHub 源码</a>
        </template>
        <template v-if="project.tags.length">
          <span aria-hidden="true">·</span>
          <span>{{ project.tags.join(' / ') }}</span>
        </template>
      </div>
    </header>

    <ProjectCover
      v-if="project.cover"
      :cover="project.cover"
      :title="project.title"
      variant="detail"
      fig-index="01"
      :eager="true"
    />

    <MarkdownContent :html="project.html" />

    <section v-if="project.gallery?.length" class="article__gallery">
      <h2>补充图表与截图</h2>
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

    <nav v-if="prev || next" class="article__nav" aria-label="相邻项目">
      <RouterLink v-if="prev" :to="`/projects/${prev.slug}`" class="article__nav-link plain-link">
        <span class="article__nav-lbl">上一篇</span>
        <span>{{ prev.title }}</span>
      </RouterLink>
      <span v-else />
      <RouterLink v-if="next" :to="`/projects/${next.slug}`" class="article__nav-link article__nav-link--right plain-link">
        <span class="article__nav-lbl">下一篇</span>
        <span>{{ next.title }}</span>
      </RouterLink>
    </nav>
  </article>
</template>

<style scoped>
.article__back {
  margin-bottom: var(--space-6);
  font-size: var(--text-sm);
}

.article__back a:hover {
  color: var(--color-text-primary);
}

.article__head {
  margin-bottom: var(--space-8);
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
  margin-bottom: var(--space-3);
}

.article__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.article__meta a {
  color: var(--color-text-secondary);
}

.article__meta a:hover {
  color: var(--color-text-primary);
}

.article__gallery {
  margin-top: var(--space-10);
}

.article__gallery h2 {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  margin-bottom: var(--space-4);
}

.article__nav {
  margin-top: var(--space-12);
  padding-top: var(--space-6);
  border-top: 1px solid var(--color-border);
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
}

.article__nav-link {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: var(--text-sm);
  color: var(--color-text-primary);
}

.article__nav-link:hover {
  opacity: 0.72;
}

.article__nav-link--right {
  text-align: right;
  margin-left: auto;
}

.article__nav-lbl {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}
</style>
