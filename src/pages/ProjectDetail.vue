<script setup lang="ts">
/**
 * ProjectDetail — 案卷页（Dossier v4）
 *
 * 阅读坡度（结构即论文）：
 * 案卷头 → TL;DR 30 秒摘要 → 指标条 → fig.01 封面图版 → 正文
 * → 系统架构 → 复盘三栏 → 技术决策 → 前后案卷导航
 */
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { projectDetails } from 'virtual:project-detail'
import { useScrollReveal } from '@/composables/useScrollReveal'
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

const currentIndex = computed(() =>
  projectDetails.findIndex((p) => p.slug === slug.value),
)

const project = computed(() =>
  currentIndex.value >= 0 ? projectDetails[currentIndex.value] ?? null : null,
)

/** 案卷编号 — 复用 frontmatter.order（时间正序 01/02/03） */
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

// Scroll Reveal — TL;DR / metrics stagger / content
const { target: projectTldr } = useScrollReveal()
const { target: projectMetrics } = useScrollReveal()
const { target: projectContent } = useScrollReveal()

onMounted(() => {
  if (!project.value) {
    router.replace({ name: 'not-found' })
  }
})
</script>

<template>
  <div v-if="project" class="page">
    <div class="container container--narrow">
      <ProjectHeader :project="project" :case-index="caseIndex" />

      <!-- v4: TL;DR 30 秒摘要 — 时间贫困读者的入口坡度 -->
      <section
        v-if="project.abstract?.length"
        ref="projectTldr"
        class="project__tldr"
        data-reveal-direction="up"
        aria-label="30 秒摘要"
      >
        <p class="project__tldr-eyebrow mono">// 30 秒摘要</p>
        <dl class="project__tldr-list">
          <div
            v-for="item in project.abstract"
            :key="item.label"
            class="project__tldr-row"
          >
            <dt class="project__tldr-label mono">{{ item.label }}</dt>
            <dd class="project__tldr-text">{{ item.text }}</dd>
          </div>
        </dl>
      </section>

      <section
        v-if="project.metrics.length"
        ref="projectMetrics"
        class="project__metrics"
        data-stagger-group
        aria-label="工程指标"
      >
        <MetricCard
          v-for="(metric, i) in project.metrics"
          :key="metric.label"
          :metric="metric"
          :data-stagger-index="i"
        />
      </section>

      <!-- fig. 01 封面图版（懒加载不阻塞 LCP） -->
      <ProjectCover
        :cover="project.cover"
        :title="project.title"
        variant="detail"
        fig-index="01"
      />

      <div ref="projectContent" data-reveal-direction="up">
        <MarkdownContent :html="project.html" />
      </div>

      <ArchitectureDiagram
        :architecture="project.architecture"
        :project-title="project.title"
      />

      <RetrospectiveSection
        v-if="project.retrospective"
        :retrospective="project.retrospective"
      />

      <DecisionSection v-if="project.decision" :decision="project.decision" />

      <ProjectNav :prev="prev" :next="next" />
    </div>
  </div>
</template>

<style scoped>
/* ===== TL;DR — surface 发丝卡 + 标签/正文两列 ===== */
.project__tldr {
  margin-bottom: var(--space-8);
  padding: var(--space-5) var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.project__tldr-eyebrow {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  font-weight: var(--font-weight-medium);
  margin-bottom: var(--space-4);
}

.project__tldr-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin: 0;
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
  letter-spacing: var(--tracking-micro);
  font-weight: var(--font-weight-medium);
}

.project__tldr-text {
  margin: 0;
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

@media (max-width: 480px) {
  .project__tldr-row {
    grid-template-columns: 1fr;
    gap: var(--space-1);
  }
}

/* ===== 指标条 ===== */
.project__metrics {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-3);
  margin-bottom: var(--space-10);
  /* Metrics 使用紧凑 stagger（60ms），适合小卡片快节奏 */
  --stagger-step: var(--stagger-step-tight);
}

@media (min-width: 480px) {
  .project__metrics {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 768px) {
  .project__metrics {
    grid-template-columns: repeat(4, 1fr);
  }
}
</style>
