<script setup lang="ts">
import { ArrowRight, Github, ArrowUpRight } from 'lucide-vue-next'
import HeroSection from '@/components/home/HeroSection.vue'
import ContactSection from '@/components/home/ContactSection.vue'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { projectSummaries as projects } from 'virtual:content'
import { timeline as timelineContent } from 'virtual:timeline-content'
import type { ContactInfo } from '@/types/contact'
import type { ProjectSummary } from '@/types/project'

// Timeline SSOT: 从 virtual:timeline-content 读取（唯一数据源 growth/timeline.md）
const timelineStages = timelineContent?.stages ?? []

const contact: ContactInfo = {
  github: 'https://github.com/l535304334',
  email: '535304334@qq.com',
}

// ===== 画布 home-narrative.html 对齐 — 成长轨迹垂直叙事 =====
// 将项目数据（projectSummaries）和时间线数据（timelineStages）合并
// 按时间正序排列：医学考试 → 两地书 → 江南出行

interface GrowthStage {
  date: string
  number: string
  label: string
  title: string
  subtitle: string
  capabilityFrom: string
  capabilityTo: string
  tags: string[]
  metricValue: string
  metricLabel: string
  github?: string
  slug: string
  isFeatured: boolean
}

// 阶段元数据 — 画布原型中的阶段标签、能力跃迁、底部指标
const STAGE_META: Record<string, { label: string; capabilityFrom: string; capabilityTo: string; metricValue: string; metricLabel: string }> = {
  'exam-system': {
    label: '单文件前端',
    capabilityFrom: '模仿',
    capabilityTo: '独立交付',
    metricValue: '14,563',
    metricLabel: '代码行数',
  },
  'love-letter': {
    label: 'Serverless 工程化',
    capabilityFrom: '单文件',
    capabilityTo: '工程化协作',
    metricValue: '17',
    metricLabel: '页面',
  },
  'jiangnan-travel': {
    label: '分布式系统',
    capabilityFrom: '工程化',
    capabilityTo: '分布式并发',
    metricValue: '218',
    metricLabel: '源文件',
  },
}

// 时间正序排列的 slug 顺序
const TIME_ORDER = ['exam-system', 'love-letter', 'jiangnan-travel']

// 合并项目和时间线数据
function buildGrowthStages(): GrowthStage[] {
  const projectMap = new Map<string, ProjectSummary>()
  for (const p of projects) {
    projectMap.set(p.slug, p)
  }

  const stages: GrowthStage[] = []
  for (const slug of TIME_ORDER) {
    const project = projectMap.get(slug)
    if (!project) continue

    const meta = STAGE_META[slug]
    if (!meta) continue

    // 从 timelineStages 中查找匹配的阶段（通过标题模糊匹配）
    const timelineStage = timelineStages.find(
      (s) => s.title.includes(project.title) || project.title.includes(s.title),
    )

    stages.push({
      date: timelineStage?.date ?? project.date,
      number: String(stages.length + 1).padStart(2, '0'),
      label: meta.label,
      title: project.title,
      subtitle: project.subtitle ?? '',
      capabilityFrom: meta.capabilityFrom,
      capabilityTo: meta.capabilityTo,
      tags: project.tags,
      metricValue: meta.metricValue,
      metricLabel: meta.metricLabel,
      github: project.github,
      slug: project.slug,
      isFeatured: slug === 'jiangnan-travel',
    })
  }
  return stages
}

const growthStages = buildGrowthStages()

// Phase 1: Scroll Reveal — section header + stages stagger
const { target: growthHead } = useScrollReveal()
const { target: growthIntro } = useScrollReveal()
const { target: growthStagesRef } = useScrollReveal()
const { target: growthFooter } = useScrollReveal()
</script>

<template>
  <div class="home">
    <HeroSection />

    <!-- ===== 成长轨迹垂直叙事 — 画布 home-narrative.html 对齐 ===== -->
    <section id="projects" class="growth" aria-labelledby="growth-title">
      <div class="container container--narrow">
        <!-- Section 1: Section Header -->
        <header ref="growthHead" class="growth__header" data-reveal-direction="up">
          <p class="growth__eyebrow mono">// 项目实践</p>
          <h1 id="growth-title" class="growth__title">成长轨迹</h1>
          <p class="growth__subtitle">三个项目，一条成长线 — 从单文件前端到分布式系统</p>
        </header>

        <!-- Section 2: Timeline Intro (三节点水平进度条) -->
        <div ref="growthIntro" class="growth__intro" data-reveal-direction="up">
          <div class="growth__intro-line" aria-hidden="true"></div>
          <div class="growth__intro-dots">
            <div class="growth__intro-item">
              <span class="growth__intro-dot" aria-hidden="true"></span>
              <span class="growth__intro-label mono">单文件</span>
            </div>
            <div class="growth__intro-item">
              <span class="growth__intro-dot" aria-hidden="true"></span>
              <span class="growth__intro-label mono">Serverless</span>
            </div>
            <div class="growth__intro-item">
              <span class="growth__intro-dot growth__intro-dot--active" aria-hidden="true"></span>
              <span class="growth__intro-label mono">分布式</span>
            </div>
          </div>
        </div>

        <!-- Section 3: Vertical Timeline Stages -->
        <div ref="growthStagesRef" class="growth__timeline" data-stagger-group>
          <!-- 连续垂直线 -->
          <div class="growth__rail" aria-hidden="true"></div>

          <div class="growth__stages">
            <article
              v-for="(stage, i) in growthStages"
              :key="stage.slug"
              class="growth__stage"
              :class="{
                'growth__stage--featured': stage.isFeatured,
                'growth__stage--mid': i === 1,
              }"
              :data-stagger-index="i"
            >
              <!-- 左侧 rail -->
              <div class="growth__stage-rail">
                <span class="growth__stage-date mono">{{ stage.date }}</span>
                <span
                  class="growth__stage-node"
                  :class="{ 'growth__stage-node--featured': stage.isFeatured }"
                  aria-hidden="true"
                >{{ stage.number }}</span>
                <span class="growth__stage-label mono">{{ stage.label }}</span>
              </div>

              <!-- 右侧卡片 -->
              <div class="growth__card">
                <div class="growth__card-head">
                  <span class="growth__card-stage mono">阶段 {{ stage.number }} · {{ stage.label }}</span>
                  <a
                    v-if="stage.github"
                    :href="stage.github"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="growth__card-github"
                    :aria-label="`${stage.title} GitHub 仓库`"
                  >
                    <Github :size="18" :stroke-width="1.75" aria-hidden="true" />
                  </a>
                </div>

                <h2 class="growth__card-title">{{ stage.title }}</h2>
                <p class="growth__card-subtitle">{{ stage.subtitle }}</p>

                <!-- 能力跃迁 -->
                <div class="growth__leap" :class="{ 'growth__leap--featured': stage.isFeatured }">
                  <ArrowUpRight :size="16" :stroke-width="2" aria-hidden="true" />
                  <span class="growth__leap-label mono">能力跃迁：</span>
                  <span class="growth__leap-text">从{{ stage.capabilityFrom }}到<span class="growth__leap-highlight">{{ stage.capabilityTo }}</span></span>
                </div>

                <!-- 技术标签 -->
                <ul class="growth__tags">
                  <li
                    v-for="tag in stage.tags"
                    :key="tag"
                    class="growth__tag mono"
                  >{{ tag }}</li>
                </ul>

                <!-- 底部：指标 + 查看详情 -->
                <div class="growth__card-foot">
                  <div class="growth__metric">
                    <span class="growth__metric-value mono" :class="{ 'growth__metric-value--featured': stage.isFeatured }">{{ stage.metricValue }}</span>
                    <span class="growth__metric-label">{{ stage.metricLabel }}</span>
                  </div>
                  <RouterLink :to="`/projects/${stage.slug}`" class="growth__cta">
                    查看详情
                    <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
                  </RouterLink>
                </div>
              </div>
            </article>
          </div>
        </div>

        <!-- Section 4: Section Footer -->
        <footer ref="growthFooter" class="growth__footer" data-reveal-direction="up">
          <p class="growth__footer-text">
            从 <span class="growth__footer-highlight mono">14,000</span> 行单文件到 <span class="growth__footer-highlight mono">218</span> 文件分布式系统
          </p>
          <p class="growth__footer-tag mono">每一行代码都是成长的证据</p>
        </footer>
      </div>
    </section>

    <ContactSection :contact="contact" />
  </div>
</template>

<style scoped>
/* System as Artifact — Home
 * 画布 home-narrative.html 对齐：成长轨迹垂直叙事
 * 左侧垂直线 + 右侧项目卡片合一，渐进强调到 amber 品牌高潮 */

.growth {
  position: relative;
  padding: var(--space-20) 0;
  overflow: hidden;
}

/* ===== Section Header ===== */
.growth__header {
  margin-bottom: var(--space-12);
}

.growth__eyebrow {
  font-size: var(--text-caption);
  color: var(--color-accent);
  letter-spacing: var(--tracking-micro);
  text-transform: uppercase;
  margin-bottom: var(--space-3);
  font-weight: var(--font-weight-medium);
}

.growth__title {
  font-size: var(--text-3xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-display);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-3);
}

.growth__title::after {
  content: '';
  display: block;
  width: 24px;
  height: 2px;
  background-color: var(--color-accent-mark);
  margin-top: var(--space-4);
  border-radius: var(--radius-xs);
}

.growth__subtitle {
  font-size: var(--text-lg);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  max-width: 36rem;
}

/* ===== Timeline Intro (三节点水平进度条) ===== */
.growth__intro {
  position: relative;
  max-width: 24rem;
  margin: 0 auto var(--space-16);
  padding: 0 var(--space-4);
}

.growth__intro-line {
  position: absolute;
  top: 5px;
  left: 16.66%;
  right: 16.66%;
  height: 1px;
  background-color: var(--color-border);
}

.growth__intro-dots {
  position: relative;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
}

.growth__intro-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-2);
}

.growth__intro-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background-color: var(--color-border);
}

.growth__intro-dot--active {
  background-color: var(--color-accent-mark);
}

.growth__intro-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* ===== Vertical Timeline ===== */
.growth__timeline {
  position: relative;
}

.growth__rail {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 20px;
  width: 1px;
  background-color: var(--color-border);
  transform-origin: top;
}

/* S-1 轨迹绘制（签名动效 ①）：rail 线随区块入场自上而下绘出
 * reduced-motion 下 composable 不设置 data-reveal → rail 保持静态可见 */
.growth__timeline[data-reveal='ready'] .growth__rail {
  transform: scaleY(0);
}

.growth__timeline[data-reveal='visible'] .growth__rail {
  transform: scaleY(1);
  transition: transform var(--duration-draw) var(--ease-out);
}

@media (min-width: 768px) {
  .growth__rail {
    left: 40px;
  }
}

.growth__stages {
  display: flex;
  flex-direction: column;
  gap: var(--space-12);
}

/* ===== Stage (左侧 rail + 右侧卡片) ===== */
.growth__stage {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: var(--space-4);
}

@media (min-width: 768px) {
  .growth__stage {
    gap: var(--space-8);
  }
}

/* 左侧 rail */
.growth__stage-rail {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
  width: 40px;
  padding-top: var(--space-4);
}

@media (min-width: 768px) {
  .growth__stage-rail {
    width: 80px;
  }
}

.growth__stage-date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  background-color: var(--color-bg);
  padding: 0 6px;
}

.growth__stage-node {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin: var(--space-3) 0;
  border-radius: 50%;
  background-color: var(--color-bg);
  border: 2px solid var(--color-border);
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

@media (min-width: 768px) {
  .growth__stage-node {
    width: 40px;
    height: 40px;
  }
}

.growth__stage-node--featured {
  border-color: var(--color-accent-mark);
  color: var(--color-accent);
}

.growth__stage-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  background-color: var(--color-bg);
  padding: 0 6px;
  text-align: center;
}

/* ===== 右侧卡片 ===== */
.growth__card {
  flex: 1;
  min-width: 0;
  padding: var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out),
    transform var(--transition-fast) var(--ease-out);
}

@media (min-width: 768px) {
  .growth__card {
    padding: var(--space-8);
  }
}

.growth__card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-md);
  transform: translateY(-2px);
}

/* Stage 03 — 品牌高潮：accent 描边（全区块唯一强调，克制表达） */
.growth__stage--featured .growth__card {
  border-color: var(--color-accent-mark);
}

.growth__stage--featured .growth__card:hover {
  border-color: var(--color-accent-strong);
  box-shadow: var(--shadow-md);
}

.growth__card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-3);
}

.growth__card-stage {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
}

.growth__card-github {
  display: inline-flex;
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}

.growth__card-github:hover {
  color: var(--color-text-primary);
}

.growth__card-title {
  font-size: var(--text-2xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  line-height: var(--leading-heading);
  margin-bottom: var(--space-2);
}

.growth__card-subtitle {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
  margin-bottom: var(--space-5);
}

/* ===== 能力跃迁 ===== */
.growth__leap {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
  margin-bottom: var(--space-4);
}

.growth__leap svg {
  color: var(--color-accent);
  flex-shrink: 0;
}

.growth__leap-label {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

.growth__leap-text {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-body);
}

.growth__leap-highlight {
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

/* Featured 能力跃迁 — amber light 背景 */
.growth__leap--featured {
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-accent-light);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  border-top: 1px solid var(--color-border);
}

.growth__leap--featured .growth__leap-text {
  font-weight: var(--font-weight-semibold);
}

/* ===== 技术标签 ===== */
.growth__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
  padding: 0;
  margin: 0 0 var(--space-5);
}

.growth__tag {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  padding: 3px var(--space-2);
  line-height: 1.5;
  letter-spacing: var(--tracking-mono);
  white-space: nowrap;
  transition:
    border-color var(--transition-fast) var(--ease-in-out),
    box-shadow var(--transition-fast) var(--ease-in-out);
}

.growth__tag:hover {
  border-color: var(--color-border-strong);
}

/* ===== 底部：指标 + 查看详情 ===== */
.growth__card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
}

.growth__metric {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
}

.growth__metric-value {
  font-size: var(--text-xl);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-display);
  font-weight: var(--font-weight-semibold);
}

.growth__metric-value--featured {
  color: var(--color-accent);
}

.growth__metric-label {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-body);
}

.growth__cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  color: var(--color-accent);
  letter-spacing: var(--tracking-body);
  transition: color var(--transition-fast) var(--ease-out);
}

.growth__cta:hover {
  color: var(--color-accent-strong);
}

/* ===== Section Footer ===== */
.growth__footer {
  margin-top: var(--space-16);
  padding-top: var(--space-8);
  border-top: 1px solid var(--color-border);
  text-align: center;
}

.growth__footer-text {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-3);
  letter-spacing: var(--tracking-body);
}

.growth__footer-highlight {
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
}

.growth__footer-tag {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* ===== 响应式 ===== */
@media (min-width: 768px) {
  .growth__title {
    font-size: var(--text-4xl);
  }

  .growth__card-title {
    font-size: var(--text-3xl);
  }
}

/* ===== 无障碍：降低动效 ===== */
@media (prefers-reduced-motion: reduce) {
  .growth__card,
  .growth__tag,
  .growth__cta {
    transition: none;
  }

  .growth__card:hover {
    transform: none;
  }
}
</style>
