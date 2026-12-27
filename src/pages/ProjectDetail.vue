<script setup lang="ts">
/**
 * ProjectDetail — 深度工程案卷（Portfolio v5.0）
 *
 * 阅读坡度：头部 → 30 秒 TL;DR → 4 列指标 → 封面图版 → 多图图廊（如有）
 * → 深度正文 → 分层架构图 → 复盘三栏 → 关键技术取舍 → 诚实边界 → 前后项目导航
 */
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { AlertCircle } from 'lucide-vue-next'
import { projectDetails } from 'virtual:project-detail'
import ProjectHeader from '@/components/project/ProjectHeader.vue'
import ProjectCover from '@/components/project/ProjectCover.vue'
import MetricCard from '@/components/project/MetricCard.vue'
import MarkdownContent from '@/components/project/MarkdownContent.vue'
import ArchitectureDiagram from '@/components/project/ArchitectureDiagram.vue'
import DecisionSection from '@/components/project/DecisionSection.vue'
import RetrospectiveSection from '@/components/project/RetrospectiveSection.vue'
import ProjectNav from '@/components/project/ProjectNav.vue'

const route = useRoute()
const router = useRouter()

const slug = computed(() => String(route.params.slug))
const currentIndex = computed(() => projectDetails.findIndex((p) => p.slug === slug.value))
const project = computed(() =>
  currentIndex.value >= 0 ? projectDetails[currentIndex.value] ?? null : null,
)

const caseIndex = computed(() => {
  const order = project.value?.order
  return order ? String(order).padStart(2, '0') : undefined
})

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
  document.title = `${project.value.title} | 赖睿轩 · 2027 届春招`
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
  <div v-if="project" class="page">
    <div class="container container--narrow">
      <ProjectHeader :project="project" :case-index="caseIndex" />

      <section v-if="project.abstract?.length" class="project__tldr bento-card" aria-label="30 秒摘要">
        <p class="project__tldr-eyebrow mono">// 30 秒摘要</p>
        <dl class="project__tldr-list">
          <div v-for="item in project.abstract" :key="item.label" class="project__tldr-row">
            <dt class="project__tldr-label mono">{{ item.label }}</dt>
            <dd class="project__tldr-text">{{ item.text }}</dd>
          </div>
        </dl>
      </section>

      <section v-if="project.metrics.length" class="project__metrics" aria-label="关键验证指标">
        <MetricCard v-for="metric in project.metrics" :key="metric.label" :metric="metric" />
      </section>

      <ProjectCover
        :cover="project.cover"
        :title="project.title"
        variant="detail"
        fig-index="01"
      />

      <MarkdownContent :html="project.html" />

      <!-- 补充实机截图 / 离线实验图表 -->
      <section v-if="project.gallery?.length" class="project__gallery" aria-label="补充图版">
        <h2 class="project__section-title">实机截图与实验图表</h2>
        <div class="project__gallery-grid">
          <ProjectCover
            v-for="(item, idx) in project.gallery"
            :key="item.src"
            :cover="item.src"
            :title="project.title"
            :caption="item.caption"
            variant="detail"
            :fig-index="String(idx + 2).padStart(2, '0')"
          />
        </div>
      </section>

      <ArchitectureDiagram
        :architecture="project.architecture"
        :project-title="project.title"
      />

      <DecisionSection v-if="project.decision" :decision="project.decision" />

      <RetrospectiveSection
        v-if="project.retrospective"
        :retrospective="project.retrospective"
      />

      <!-- 诚实边界与未验证事项 -->
      <section v-if="project.boundaries?.length" class="project__boundaries bento-card" aria-label="已知限制与未验证边界">
        <div class="project__boundaries-head">
          <AlertCircle :size="16" aria-hidden="true" />
          <h2 class="project__boundaries-title">诚实边界与已知限制</h2>
        </div>
        <ul class="project__boundaries-list">
          <li v-for="item in project.boundaries" :key="item">{{ item }}</li>
        </ul>
      </section>

      <ProjectNav :prev="prev" :next="next" />
    </div>
  </div>
</template>

<style scoped>
.project__tldr {
  padding: var(--space-5) var(--space-6);
  margin-bottom: var(--space-6);
}

.project__tldr-eyebrow {
  font-size: var(--text-xs);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-3);
}

.project__tldr-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.project__tldr-row {
  display: grid;
  grid-template-columns: 3.5rem 1fr;
  gap: var(--space-4);
  align-items: baseline;
}

.project__tldr-label {
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

.project__tldr-text {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
}

@media (max-width: 480px) {
  .project__tldr-row {
    grid-template-columns: 1fr;
    gap: var(--space-1);
  }
}

.project__metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  margin-bottom: var(--space-8);
}

@media (min-width: 720px) {
  .project__metrics {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.project__gallery {
  margin-top: var(--space-12);
}

.project__section-title {
  font-size: var(--text-xl);
  padding-bottom: var(--space-3);
  margin-bottom: var(--space-4);
  border-bottom: 1px solid var(--color-border);
}

.project__gallery-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

.project__boundaries {
  margin-top: var(--space-10);
  padding: var(--space-5) var(--space-6);
  border-left: 3px solid var(--color-warning);
}

.project__boundaries-head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-warning);
  margin-bottom: var(--space-3);
}

.project__boundaries-title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.project__boundaries-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-left: var(--space-5);
}

.project__boundaries-list li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}
</style>
