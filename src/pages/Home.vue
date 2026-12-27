<script setup lang="ts">
/**
 * Home — Portfolio v5.0（Linear Dark-First + Bento Grid 求职版）
 *
 * 30 秒招聘官阅读链路：
 * Hero + 量化证据 Bento → 4 大旗舰项目 Bento 矩阵 → 开源 Agent Skills 精选 →
 * 核心技术栈与证据链 → 零摩擦联系尾栏
 */
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Check,
  FileText,
  Github,
  Mail,
  Server,
  Workflow,
  Layout,
  Sparkles,
} from 'lucide-vue-next'
import { projectSummaries } from 'virtual:content'
import { aiEngineering } from 'virtual:ai-engineering-content'
import { skills } from 'virtual:skills-content'
import ProjectCover from '@/components/project/ProjectCover.vue'

const EMAIL = '535304334@qq.com'
const GITHUB = 'https://github.com/l535304334'
const copied = ref(false)

async function copyEmail() {
  try {
    await navigator.clipboard.writeText(EMAIL)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    copied.value = false
  }
}

const evidenceStats = [
  {
    value: '246',
    label: '自动化测试',
    sub: '188 Java + 19 Vue + 39 Python',
    to: '/projects/adaptive-quiz-system',
  },
  {
    value: '720k',
    label: '离线仿真决策',
    sub: 'LinUCB 冻结配置评估',
    to: '/projects/adaptive-quiz-system',
  },
  {
    value: '12/12',
    label: '原生故障恢复',
    sub: 'Windows + 万题 212.3 ms',
    to: '/projects/interactive-quiz-system',
  },
  {
    value: '2',
    label: '开源 Agent Skill',
    sub: '含正负例 Evals 与校验脚本',
    to: '/ai-engineering',
  },
]

const projectTitleMap: Record<string, string> = {
  'adaptive-quiz-system': '自适应刷题',
  'interactive-quiz-system': '离线刷题 v1.0',
  'jiangnan-travel': '江南出行',
  'love-letter': '两地 Love',
}

function getCategoryIcon(icon?: string) {
  switch (icon) {
    case 'server':
      return Server
    case 'workflow':
      return Workflow
    case 'layout':
      return Layout
    default:
      return Sparkles
  }
}
</script>

<template>
  <div class="home">
    <!-- ===== 1. Hero Bento 顶栏 ===== -->
    <section class="hero bg-grid" aria-label="个人定位与核心证据">
      <div class="container">
        <div class="hero__bento">
          <!-- 主定位卡 -->
          <div class="hero__main bento-card">
            <div class="hero__status-row">
              <span class="status-pill">
                <span class="status-pill__dot" aria-hidden="true"></span>
                Open to Work · 2027 届春招
              </span>
              <span class="hero__school mono">南昌大学 · 软件工程</span>
            </div>

            <h1 class="hero__title">
              赖睿轩
              <span class="hero__title-accent">Java 后端 · 全栈 · AI 应用落地</span>
            </h1>

            <p class="hero__desc">
              专注<strong>事务与并发控制</strong>、<strong>跨端离线安全架构</strong>与<strong>可控 Agent 工程化</strong>。
              四个完整项目均附开源源码、量化指标与诚实边界——让面试官 30 秒看懂真实工程上限。
            </p>

            <div class="hero__actions">
              <a href="#projects" class="btn btn--primary">
                <span>查看核心项目</span>
                <ArrowRight :size="15" aria-hidden="true" />
              </a>
              <RouterLink to="/resume" class="btn btn--secondary">
                <FileText :size="15" aria-hidden="true" />
                <span>在线简历 / PDF</span>
              </RouterLink>
              <a
                :href="GITHUB"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn--ghost"
              >
                <Github :size="15" aria-hidden="true" />
                <span>GitHub</span>
              </a>
              <button
                type="button"
                class="btn btn--ghost"
                :aria-label="copied ? '已复制联系邮箱' : '一键复制联系邮箱'"
                @click="copyEmail"
              >
                <Check v-if="copied" :size="15" aria-hidden="true" />
                <Copy v-else :size="15" aria-hidden="true" />
                <span>{{ copied ? '已复制邮箱' : '复制邮箱' }}</span>
              </button>
            </div>
          </div>

          <!-- 右侧量化工程证据 2x2 Bento -->
          <div class="hero__stats" aria-label="关键工程量化指标">
            <RouterLink
              v-for="stat in evidenceStats"
              :key="stat.label"
              :to="stat.to"
              class="stat-card bento-card bento-card--interactive"
            >
              <div class="stat-card__top">
                <span class="stat-card__value mono">{{ stat.value }}</span>
                <ArrowUpRight :size="15" class="stat-card__arrow" aria-hidden="true" />
              </div>
              <p class="stat-card__label">{{ stat.label }}</p>
              <p class="stat-card__sub mono">{{ stat.sub }}</p>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>

    <!-- ===== 2. 旗舰项目 Bento 矩阵 ===== -->
    <section id="projects" class="home__section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// Featured Case Studies</p>
            <h2 class="section-head__title">核心工程项目（4）</h2>
            <p class="section-head__desc">
              每个项目均按「问题约束 → 架构与取舍 → 验证指标 → 诚实边界」展开，附真实仓库截图与实验图表。
            </p>
          </div>
          <a :href="GITHUB" target="_blank" rel="noopener noreferrer" class="section-head__link">
            <span>浏览全部 GitHub 仓库</span>
            <ArrowUpRight :size="15" aria-hidden="true" />
          </a>
        </div>

        <div class="projects-grid">
          <article
            v-for="project in projectSummaries"
            :key="project.slug"
            class="project-card bento-card bento-card--interactive"
            :class="{ 'project-card--wide': project.bentoSpan === 'wide' }"
          >
            <RouterLink :to="`/projects/${project.slug}`" class="project-card__cover-link" tabindex="-1" aria-hidden="true">
              <div class="project-card__cover">
                <ProjectCover
                  :cover="project.cover"
                  :title="project.title"
                  variant="thumb"
                />
              </div>
            </RouterLink>

            <div class="project-card__body">
              <div class="project-card__meta">
                <span class="tag tag--accent">{{ project.category ?? '工程项目' }}</span>
                <span class="project-card__date mono">{{ project.date }}</span>
              </div>

              <h3 class="project-card__title">
                <RouterLink :to="`/projects/${project.slug}`" class="project-card__title-link">
                  {{ project.title }}
                </RouterLink>
              </h3>

              <p class="project-card__subtitle">{{ project.subtitle }}</p>

              <!-- 精简量化指标条 -->
              <div v-if="project.metrics.length" class="project-card__metrics">
                <div
                  v-for="m in project.metrics.slice(0, 3)"
                  :key="m.label"
                  class="project-card__metric"
                >
                  <span class="project-card__metric-val mono">{{ m.value }}</span>
                  <span class="project-card__metric-lbl">{{ m.label.split('（')[0] }}</span>
                </div>
              </div>

              <div class="project-card__tags">
                <span v-for="t in project.tags.slice(0, 5)" :key="t" class="tag">{{ t }}</span>
              </div>

              <div class="project-card__footer">
                <RouterLink :to="`/projects/${project.slug}`" class="project-card__cta">
                  <span>阅读案卷</span>
                  <ArrowRight :size="14" aria-hidden="true" />
                </RouterLink>
                <a
                  v-if="project.github"
                  :href="project.github"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="project-card__repo"
                >
                  <Github :size="14" aria-hidden="true" />
                  <span>源码</span>
                </a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ===== 3. AI 工程与开源 Agent Skills ===== -->
    <section v-if="aiEngineering?.skills.length" class="home__section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// AI Engineering & Open Source</p>
            <h2 class="section-head__title">开源 Agent Skills（2）</h2>
            <p class="section-head__desc">
              将大模型工作流工程化为带模式边界、自动校验与正负例路由评估（Evals）的可复用资产。
            </p>
          </div>
          <RouterLink to="/ai-engineering" class="section-head__link">
            <span>查看完整 AI 工程实践</span>
            <ArrowRight :size="15" aria-hidden="true" />
          </RouterLink>
        </div>

        <div class="skills-oss-grid">
          <article
            v-for="skill in aiEngineering.skills"
            :key="skill.name"
            class="oss-card bento-card bento-card--interactive"
          >
            <div class="oss-card__head">
              <div>
                <h3 class="oss-card__name mono">{{ skill.name }}</h3>
                <p class="oss-card__platform">{{ skill.platform }}</p>
              </div>
              <span class="tag tag--secondary">{{ skill.version }}</span>
            </div>
            <p class="oss-card__summary">{{ skill.summary }}</p>
            <p class="oss-card__verify mono">✓ {{ skill.verification }}</p>
            <div class="oss-card__footer">
              <RouterLink to="/ai-engineering" class="project-card__cta">
                <span>查看设计与边界</span>
                <ArrowRight :size="14" aria-hidden="true" />
              </RouterLink>
              <a
                :href="skill.repo"
                target="_blank"
                rel="noopener noreferrer"
                class="project-card__repo"
              >
                <Github :size="14" aria-hidden="true" />
                <span>GitHub</span>
              </a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ===== 4. 核心技术栈与证据矩阵 ===== -->
    <section v-if="skills?.categories?.length" id="stack" class="home__section">
      <div class="container">
        <div class="section-head">
          <div>
            <p class="section-head__eyebrow">// Tech Stack & Proof</p>
            <h2 class="section-head__title">核心技术栈与证据链</h2>
            <p class="section-head__desc">
              {{ skills.subtitle }}
            </p>
          </div>
        </div>

        <div class="stack-grid">
          <article
            v-for="cat in skills.categories"
            :key="cat.name"
            class="stack-card bento-card"
          >
            <div class="stack-card__head">
              <component
                :is="getCategoryIcon(cat.icon)"
                :size="17"
                :stroke-width="1.75"
                class="stack-card__icon"
                aria-hidden="true"
              />
              <h3 class="stack-card__title">{{ cat.name }}</h3>
            </div>
            <p class="stack-card__items">{{ cat.items }}</p>
            <div v-if="cat.proof?.length" class="stack-card__proof">
              <RouterLink
                v-for="slug in cat.proof"
                :key="slug"
                :to="`/projects/${slug}`"
                class="evidence"
              >
                {{ projectTitleMap[slug] ?? slug }}
              </RouterLink>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- ===== 5. 零摩擦联系尾栏 ===== -->
    <section class="home__section home__section--last">
      <div class="container">
        <div class="cta-band bento-card">
          <div>
            <p class="section-head__eyebrow">// Get in Touch</p>
            <h2 class="cta-band__title">正在寻找 2027 届春招后端 / 全栈 / AI 应用岗位</h2>
            <p class="cta-band__desc">
              所有核心项目的代码、并发锁序、数值验证与局限边界均可随时展开深聊。
            </p>
          </div>
          <div class="cta-band__actions">
            <a :href="`mailto:${EMAIL}`" class="btn btn--primary">
              <Mail :size="15" aria-hidden="true" />
              <span>发送邮件</span>
            </a>
            <button type="button" class="btn btn--secondary" @click="copyEmail">
              <Check v-if="copied" :size="15" aria-hidden="true" />
              <Copy v-else :size="15" aria-hidden="true" />
              <span>{{ copied ? '已复制' : EMAIL }}</span>
            </button>
            <RouterLink to="/resume" class="btn btn--ghost">
              <FileText :size="15" aria-hidden="true" />
              <span>简历 / PDF</span>
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* ===== Hero Bento ===== */
.hero {
  padding: clamp(2rem, 1.5rem + 2.5vw, 3.75rem) 0 var(--space-8);
  border-bottom: 1px solid var(--color-border);
}

.hero__bento {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 960px) {
  .hero__bento {
    grid-template-columns: 1.55fr 1fr;
    align-items: stretch;
  }
}

.hero__main {
  padding: clamp(1.5rem, 1.2rem + 1.5vw, 2.5rem);
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--space-5);
}

.hero__status-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.hero__school {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.hero__title {
  font-size: var(--text-hero);
  font-weight: var(--font-weight-semibold);
  letter-spacing: var(--tracking-hero);
  line-height: 1.12;
  color: var(--color-text-primary);
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.hero__title-accent {
  font-size: clamp(1.15rem, 0.95rem + 0.8vw, 1.55rem);
  font-weight: var(--font-weight-medium);
  color: var(--color-accent);
  letter-spacing: -0.01em;
}

.hero__desc {
  font-size: var(--text-base);
  line-height: var(--leading-prose);
  color: var(--color-text-secondary);
  max-width: 38rem;
}

.hero__desc strong {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-medium);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding-top: var(--space-1);
}

/* 右侧 2x2 量化证据卡 */
.hero__stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.stat-card {
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-2);
  color: inherit;
}

.stat-card__top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.stat-card__value {
  font-size: clamp(1.5rem, 1.2rem + 1vw, 2.1rem);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: -0.03em;
  line-height: 1.1;
}

.stat-card__arrow {
  color: var(--color-text-muted);
  transition: color var(--transition-fast), transform var(--transition-fast);
  flex-shrink: 0;
}

.stat-card:hover .stat-card__arrow {
  color: var(--color-accent);
  transform: translate(2px, -2px);
}

.stat-card__label {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  margin-top: var(--space-1);
}

.stat-card__sub {
  font-size: 11px;
  color: var(--color-text-muted);
  line-height: 1.45;
}

/* ===== 通用区块 ===== */
.home__section {
  padding: var(--section-padding-y) 0 0;
}

.home__section--last {
  padding-bottom: var(--section-padding-y);
}

/* ===== 项目 Bento 矩阵 ===== */
.projects-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-5);
}

@media (min-width: 820px) {
  .projects-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.project-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.project-card__cover-link {
  display: block;
  border-bottom: 1px solid var(--color-border);
  background-color: var(--color-surface-elevated);
}

.project-card__cover {
  padding: var(--space-3);
}

.project-card__body {
  padding: var(--space-5) var(--space-6) var(--space-6);
  display: flex;
  flex-direction: column;
  flex: 1;
  gap: var(--space-3);
}

.project-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.project-card__date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.project-card__title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  line-height: 1.3;
}

.project-card__title-link {
  color: var(--color-text-primary);
}

.project-card__title-link:hover {
  color: var(--color-accent);
}

.project-card__subtitle {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.project-card__metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-2);
  padding: var(--space-3);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface-elevated);
  border: 1px solid var(--color-border);
}

.project-card__metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.project-card__metric-val {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.project-card__metric-lbl {
  font-size: 11px;
  color: var(--color-text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.project-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1);
}

.project-card__footer {
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.project-card__cta {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-accent);
}

.project-card__cta:hover {
  color: var(--color-accent-strong);
}

.project-card__repo {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--text-xs);
  font-family: var(--font-mono);
  color: var(--color-text-muted);
}

.project-card__repo:hover {
  color: var(--color-text-primary);
}

/* ===== 开源 Agent Skills ===== */
.skills-oss-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 768px) {
  .skills-oss-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.oss-card {
  padding: var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.oss-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
}

.oss-card__name {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  word-break: break-word;
}

.oss-card__platform {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-top: 2px;
}

.oss-card__summary {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.oss-card__verify {
  font-size: 11px;
  color: var(--color-status-open);
  background-color: var(--color-status-open-subtle);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-xs);
  line-height: 1.5;
}

.oss-card__footer {
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* ===== 技术栈与证据矩阵 ===== */
.stack-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-4);
}

@media (min-width: 640px) {
  .stack-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.stack-card {
  padding: var(--space-5) var(--space-6);
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.stack-card__head {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.stack-card__icon {
  color: var(--color-accent);
  flex-shrink: 0;
}

.stack-card__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
}

.stack-card__items {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
}

.stack-card__proof {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: auto;
  padding-top: var(--space-2);
}

/* ===== 联系尾栏 ===== */
.cta-band {
  padding: clamp(1.5rem, 1.2rem + 1.5vw, 2.5rem);
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

@media (min-width: 820px) {
  .cta-band {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}

.cta-band__title {
  font-size: clamp(1.25rem, 1.1rem + 0.6vw, 1.55rem);
  margin-bottom: var(--space-2);
}

.cta-band__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.cta-band__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  flex-shrink: 0;
}
</style>
