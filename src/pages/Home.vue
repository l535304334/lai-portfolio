<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import {
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Check,
  Code2,
  Cpu,
  FileText,
  GraduationCap,
  Layers,
  Layout,
  Mail,
  Server,
  Wrench,
} from 'lucide-vue-next'
import { projectSummaries } from 'virtual:content'
import { skills } from 'virtual:skills-content'
import ProjectCover from '@/components/project/ProjectCover.vue'

type CopySource = 'hero' | 'banner'

const EMAIL = '535304334@qq.com'
const GITHUB = 'https://github.com/l535304334'
const copiedSource = ref<CopySource | null>(null)
let copyTimer: number | null = null

function fallbackCopyText(text: string): boolean {
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.setAttribute('aria-hidden', 'true')
  textarea.style.position = 'fixed'
  textarea.style.top = '-9999px'
  textarea.style.left = '-9999px'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  } finally {
    document.body.removeChild(textarea)
    active?.focus()
  }
  return ok
}

async function copyEmail(source: CopySource) {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
  let ok = false
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(EMAIL)
      ok = true
    } else {
      ok = fallbackCopyText(EMAIL)
    }
  } catch {
    ok = fallbackCopyText(EMAIL)
  }

  if (ok) {
    copiedSource.value = source
    copyTimer = window.setTimeout(() => {
      copiedSource.value = null
      copyTimer = null
    }, 1800)
  } else {
    copiedSource.value = null
  }
}

onUnmounted(() => {
  if (copyTimer !== null) {
    window.clearTimeout(copyTimer)
    copyTimer = null
  }
})

const heroFacts = [
  { label: '教育背景', value: '南昌大学 · 软件工程', note: '2027 届本科 · CET-4 516', icon: GraduationCap },
  { label: '企业实习', value: '江南出行 · 全栈实习生', note: '2026.07 – 2026.08', icon: Briefcase },
  { label: '主力技术', value: 'Java 17 · Spring Boot', note: 'MySQL 8 · Redis · Vue3', icon: Server },
  { label: '工程交付', value: '4 个全栈与离线项目', note: '开源源码 · 自动化测试', icon: Layers },
]

const internTags = ['Java 17', 'Spring Boot', 'MySQL 8', 'Redis', 'Vue 3', 'DeepSeek']

type CategoryKey = 'all' | 'backend' | 'fullstack' | 'offline'
const activeCategory = ref<CategoryKey>('all')

const filterTabs = computed(() => [
  { key: 'all' as CategoryKey, label: '全部', count: projectSummaries.length },
  {
    key: 'backend' as CategoryKey,
    label: 'Java 后端',
    count: projectSummaries.filter((p) => p.category === 'backend').length,
  },
  {
    key: 'fullstack' as CategoryKey,
    label: '全栈 / 小程序',
    count: projectSummaries.filter((p) => p.category === 'fullstack').length,
  },
  {
    key: 'offline' as CategoryKey,
    label: '跨端 / 离线',
    count: projectSummaries.filter((p) => p.category === 'offline').length,
  },
])

const activeCategoryLabel = computed(
  () => filterTabs.value.find((t) => t.key === activeCategory.value)?.label ?? '全部',
)

const filteredProjects = computed(() => {
  if (activeCategory.value === 'all') return projectSummaries
  return projectSummaries.filter((p) => p.category === activeCategory.value)
})

const coreSkills = new Set(['Java 17', 'Spring Boot 3.5', 'MySQL 8', 'Redis'])

function getSkillIcon(name: string) {
  if (name.includes('后端')) return Server
  if (name.includes('前端')) return Layout
  if (name.includes('算法') || name.includes('AI')) return Cpu
  return Wrench
}

function splitItems(items: string): string[] {
  return items
    .split(/[、]/)
    .map((s) => s.trim())
    .filter(Boolean)
}
</script>

<template>
  <div class="home container">
    <!-- 模块 1：Hero 身份与关键事实看板 -->
    <section class="hero-card surface-card">
      <div class="hero-card__left">
        <div class="hero-badge">
          <Code2 :size="14" :stroke-width="2" aria-hidden="true" />
          <span>赖睿轩 · 2027 届春招 · Java 后端 / 全栈开发</span>
        </div>

        <h1 class="hero-card__title">专注高并发一致性、<br />事务设计与工程落地</h1>

        <p class="hero-card__desc">
          南昌大学软件工程本科（2023 级，2027.06 毕业），熟悉 Spring Boot、MySQL 8、Redis 与前后端工程化交付。
        </p>

        <div class="hero-actions">
          <RouterLink to="/resume" class="btn btn--primary">
            <FileText :size="15" :stroke-width="2" aria-hidden="true" />
            <span>查看在线简历</span>
          </RouterLink>
          <a :href="GITHUB" target="_blank" rel="noopener noreferrer" class="btn btn--secondary">
            <span>GitHub 源码</span>
            <ArrowUpRight :size="15" :stroke-width="2" aria-hidden="true" />
          </a>
          <button type="button" class="btn btn--secondary btn--email-hero" @click="copyEmail('hero')">
            <Check v-if="copiedSource === 'hero'" :size="15" :stroke-width="2" aria-hidden="true" />
            <Mail v-else :size="15" :stroke-width="2" aria-hidden="true" />
            <span class="copy-label-stack">
              <span class="copy-label-stack__item" :class="{ 'is-hidden': copiedSource === 'hero' }" :aria-hidden="copiedSource === 'hero'">{{ EMAIL }}</span>
              <span class="copy-label-stack__item" :class="{ 'is-hidden': copiedSource !== 'hero' }" :aria-hidden="copiedSource !== 'hero'">已复制邮箱</span>
            </span>
          </button>
        </div>
      </div>

      <div class="hero-facts" aria-label="关键信息概览">
        <div v-for="fact in heroFacts" :key="fact.label" class="fact-tile">
          <div class="fact-tile__head">
            <component :is="fact.icon" :size="14" :stroke-width="2" class="fact-tile__icon" aria-hidden="true" />
            <span class="fact-tile__label">{{ fact.label }}</span>
          </div>
          <div class="fact-tile__value">{{ fact.value }}</div>
          <div class="fact-tile__note mono">{{ fact.note }}</div>
        </div>
      </div>
    </section>

    <!-- 模块 2：实习经历独立卡片 -->
    <section class="block">
      <div class="section-head">
        <h2 class="section-title">
          <span class="section-num">01</span>
          <span>实习经历</span>
        </h2>
      </div>
      <article class="intern-card surface-card">
        <div class="intern-card__head">
          <div>
            <h3 class="intern-card__role">全栈开发实习生 · 江西省江南出行运输服务有限公司</h3>
            <p class="intern-card__sub">独立完成网约车与城际班线三端系统（乘客 / 司机 / 管理后台）</p>
          </div>
          <span class="date-chip mono">2026.07 – 2026.08</span>
        </div>

        <ul class="intern-points">
          <li class="intern-point">
            <strong>并发派单</strong>
            <span>事务内统一“先订单后司机”锁序，配合 MySQL 8 <code>SKIP LOCKED</code> 与提交后推送。</span>
          </li>
          <li class="intern-point">
            <strong>会话与库存</strong>
            <span>多角色独立 HttpOnly Cookie 隔离；班线推荐不占座，下单事务锁班次防超卖。</span>
          </li>
          <li class="intern-point">
            <strong>AI 降级</strong>
            <span>班线推荐 Agent 仅传脱敏结构化字段，3 秒超时无重试，异常自动切本地计算。</span>
          </li>
        </ul>

        <div class="intern-card__foot">
          <ul class="chip-row mono" aria-label="实习技术栈">
            <li v-for="tag in internTags" :key="tag" class="chip">{{ tag }}</li>
          </ul>
          <RouterLink to="/projects/jiangnan-travel" class="card-cta plain-link">
            <span>查看项目案例</span>
            <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
          </RouterLink>
        </div>
      </article>
    </section>

    <!-- 模块 3：核心项目 2×2 卡片网格 + 方向筛选 -->
    <section id="projects" class="block">
      <div class="section-head">
        <h2 class="section-title">
          <span class="section-num">02</span>
          <span>核心项目</span>
        </h2>
        <RouterLink to="/ai-engineering" class="section-more plain-link">
          <span>开源工具与 AI 落地</span>
          <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
        </RouterLink>
      </div>

      <div class="filter-bar" role="group" aria-label="项目方向筛选">
        <button
          v-for="tab in filterTabs"
          :key="tab.key"
          type="button"
          :aria-pressed="activeCategory === tab.key"
          class="filter-tab"
          :class="{ 'filter-tab--active': activeCategory === tab.key }"
          @click="activeCategory = tab.key"
        >
          <span>{{ tab.label }}</span>
          <span class="filter-tab__count mono">{{ tab.count }}</span>
        </button>
        <span class="sr-only" aria-live="polite">
          当前筛选：{{ activeCategoryLabel }}，共 {{ filteredProjects.length }} 个项目
        </span>
      </div>

      <ul class="project-grid">
        <li v-for="(project, idx) in filteredProjects" :key="project.slug" class="project-card surface-card">
          <RouterLink
            v-if="project.cover"
            :to="`/projects/${project.slug}`"
            class="project-card__thumb plain-link"
            :aria-label="`查看 ${project.title} 详情`"
          >
            <ProjectCover :cover="project.cover" :title="project.title" variant="thumb" :eager="idx < 2" />
          </RouterLink>

          <div class="project-card__body">
            <div class="project-card__meta">
              <span class="date-chip mono">{{ project.date }}</span>
              <a
                v-if="project.github"
                :href="project.github"
                target="_blank"
                rel="noopener noreferrer"
                class="project-card__repo plain-link"
                :aria-label="`查看 ${project.title} GitHub 源码`"
              >
                <span>源码</span>
                <ArrowUpRight :size="13" :stroke-width="2" aria-hidden="true" />
              </a>
            </div>

            <RouterLink :to="`/projects/${project.slug}`" class="project-card__title plain-link">
              {{ project.title }}
            </RouterLink>

            <p class="project-card__desc">{{ project.subtitle }}</p>

            <dl v-if="project.metrics?.length" class="project-metrics">
              <div
                v-for="m in project.metrics.slice(0, 2)"
                :key="m.label"
                class="project-metric"
              >
                <dt class="project-metric__lbl">{{ m.label }}</dt>
                <dd class="project-metric__val">{{ m.value }}</dd>
              </div>
            </dl>

            <div class="project-card__foot">
              <ul v-if="project.tags.length" class="chip-row mono" aria-label="技术栈">
                <li v-for="tag in project.tags.slice(0, 4)" :key="tag" class="chip">{{ tag }}</li>
              </ul>
              <RouterLink :to="`/projects/${project.slug}`" class="card-cta plain-link">
                <span>查看详情</span>
                <ArrowRight :size="14" :stroke-width="2" aria-hidden="true" />
              </RouterLink>
            </div>
          </div>
        </li>
      </ul>
    </section>

    <!-- 模块 4：常用技术 2×2 模块卡片网格 -->
    <section v-if="skills?.categories?.length" id="stack" class="block">
      <div class="section-head">
        <h2 class="section-title">
          <span class="section-num">03</span>
          <span>常用技术</span>
        </h2>
      </div>
      <div class="stack-grid">
        <div v-for="cat in skills.categories" :key="cat.name" class="stack-card surface-card">
          <div class="stack-card__head">
            <span class="stack-card__icon-wrap">
              <component :is="getSkillIcon(cat.name)" :size="15" :stroke-width="2" aria-hidden="true" />
            </span>
            <h3 class="stack-card__title">{{ cat.name }}</h3>
          </div>
          <ul class="chip-row">
            <li
              v-for="item in splitItems(cat.items)"
              :key="item"
              class="skill-chip"
              :class="{ 'skill-chip--core': coreSkills.has(item) }"
            >
              {{ item }}
            </li>
          </ul>
        </div>
      </div>
    </section>

    <!-- 模块 5：春招联系横幅闭环 -->
    <section class="contact-banner surface-card">
      <div class="contact-banner__copy">
        <h2 class="contact-banner__title">2027 届春招求职中 · 期待 Java 后端 / 全栈岗位交流</h2>
        <p class="contact-banner__desc">欢迎查看在线简历或通过邮件联系，可快速响应面试沟通。</p>
      </div>
      <div class="contact-banner__actions">
        <RouterLink to="/resume" class="btn btn--primary">
          <FileText :size="15" :stroke-width="2" aria-hidden="true" />
          <span>查看 / 导出简历</span>
        </RouterLink>
        <button type="button" class="btn btn--secondary btn--email-banner" @click="copyEmail('banner')">
          <Check v-if="copiedSource === 'banner'" :size="15" :stroke-width="2" aria-hidden="true" />
          <Mail v-else :size="15" :stroke-width="2" aria-hidden="true" />
          <span class="copy-label-stack">
            <span class="copy-label-stack__item" :class="{ 'is-hidden': copiedSource === 'banner' }" :aria-hidden="copiedSource === 'banner'">复制邮箱</span>
            <span class="copy-label-stack__item" :class="{ 'is-hidden': copiedSource !== 'banner' }" :aria-hidden="copiedSource !== 'banner'">已复制邮箱</span>
          </span>
        </button>
        <a :href="GITHUB" target="_blank" rel="noopener noreferrer" class="btn btn--secondary">
          <span>GitHub</span>
          <ArrowUpRight :size="15" :stroke-width="2" aria-hidden="true" />
        </a>
      </div>
    </section>

    <Teleport to="body">
      <div class="copy-toast-wrap" aria-live="polite" aria-atomic="true">
        <Transition name="toast">
          <div v-if="copiedSource !== null" class="copy-toast" role="status">
            <Check :size="14" :stroke-width="2.2" aria-hidden="true" />
            <span>已复制邮箱：{{ EMAIL }}</span>
          </div>
        </Transition>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.home {
  display: flex;
  flex-direction: column;
  gap: var(--space-10);
}

.block {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

/* ===== 模块 1：Hero 身份与关键事实看板 ===== */
.hero-card {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr);
  gap: var(--space-8);
  padding: var(--space-8);
  border-color: var(--color-border-strong);
}

.hero-card__left {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: var(--space-4);
  min-width: 0;
}

.hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  align-self: flex-start;
  padding: 4px 10px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border-strong);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
}

.hero-badge svg {
  color: var(--color-accent);
}

.hero-card__title {
  font-size: clamp(1.5rem, 1.22rem + 1.1vw, 1.95rem);
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.025em;
  line-height: 1.32;
  color: var(--color-text-primary);
}

.hero-card__desc {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  line-height: 1.65;
  max-width: 34rem;
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-1);
}

.btn--email-hero {
  min-width: 11.75rem;
}

.btn--email-banner {
  min-width: 6.75rem;
}

.copy-label-stack {
  display: inline-grid;
  place-items: center;
}

.copy-label-stack__item {
  grid-area: 1 / 1;
}

.copy-label-stack__item.is-hidden {
  visibility: hidden;
}

.hero-facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  align-content: center;
}

.fact-tile {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
}

.fact-tile__head {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.fact-tile__icon {
  color: var(--color-accent);
  flex-shrink: 0;
}

.fact-tile__label {
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  color: var(--color-text-muted);
}

.fact-tile__value {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.35;
}

.fact-tile__note {
  font-size: 11px;
  color: var(--color-text-muted);
}

/* ===== 通用胶囊与链接 ===== */
.date-chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  color: var(--color-text-secondary);
  font-size: 11px;
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

.chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip {
  font-size: 11px;
  color: var(--color-text-secondary);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 5px;
  padding: 2px 8px;
  line-height: 1.5;
}

.card-cta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  white-space: nowrap;
  transition: gap var(--transition-fast), color var(--transition-fast);
}

.card-cta:hover {
  gap: 7px;
  color: var(--color-accent-hover);
}

.section-more {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: var(--radius-xs);
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-card);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-secondary);
  transition: border-color var(--transition-fast), color var(--transition-fast);
}

.section-more:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

/* ===== 筛选 Tab ===== */
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.filter-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 13px;
  border-radius: 9999px;
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-card);
  color: var(--color-text-secondary);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  transition:
    background-color var(--transition-fast),
    border-color var(--transition-fast),
    color var(--transition-fast);
}

.filter-tab:hover {
  border-color: var(--color-accent);
  color: var(--color-accent);
}

.filter-tab--active {
  background-color: var(--color-ink);
  border-color: var(--color-ink);
  color: var(--color-ink-contrast);
}

.filter-tab--active:hover {
  color: var(--color-ink-contrast);
}

.filter-tab__count {
  font-size: 11px;
  opacity: 0.78;
}

/* ===== 模块 2：实习经历独立卡片 ===== */
.intern-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
  padding: var(--space-6);
  border-color: var(--color-border-strong);
}

.intern-card__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-3);
  flex-wrap: wrap;
}

.intern-card__role {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.intern-card__sub {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.intern-points {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-3);
}

.intern-point {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.intern-point strong {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.intern-point code {
  font-size: 11px;
  padding: 1px 4px;
  border-radius: 3px;
  background-color: var(--color-surface);
  color: var(--color-text-primary);
}

.intern-card__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  flex-wrap: wrap;
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

/* ===== 模块 3：核心项目 2×2 卡片网格 ===== */
.project-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-5);
}

.project-card {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  transition:
    transform var(--transition-fast),
    border-color var(--transition-fast),
    box-shadow var(--transition-normal);
}

.project-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-accent-border);
  box-shadow: var(--shadow-card-hover);
}

.project-card__thumb {
  display: block;
  width: 100%;
  border-bottom: 1px solid var(--color-border);
  overflow: hidden;
}

.project-card:hover :deep(.device-browser),
.project-card:hover :deep(.device-phone) {
  transform: translateY(-4px);
}

.project-card__body {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  padding: var(--space-5);
}

.project-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.project-card__repo {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  transition: color var(--transition-fast);
}

.project-card__repo:hover {
  color: var(--color-accent);
}

.project-card__title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.35;
  transition: color var(--transition-fast);
}

.project-card__title:hover {
  color: var(--color-accent);
}

.project-card__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.62;
}

.project-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.project-metric {
  padding: 7px 10px;
  border-radius: var(--radius-xs);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  min-width: 0;
}

.project-metric__lbl {
  font-size: 11px;
  color: var(--color-text-muted);
  margin-bottom: 2px;
}

.project-metric__val {
  font-size: 12px;
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  line-height: 1.35;
  overflow-wrap: break-word;
}

.project-card__foot {
  margin-top: auto;
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: var(--space-3);
}

.project-card__foot .chip-row {
  gap: 6px;
}

.project-card__foot .chip {
  padding: 2px 8px;
}

.project-card__foot .card-cta {
  align-self: flex-end;
}

/* ===== 模块 4：常用技术 2×2 模块卡片网格 ===== */
.stack-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-4);
}

.stack-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5);
}

.stack-card__head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.stack-card__icon-wrap {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  color: var(--color-accent);
  border: 1px solid var(--color-border);
  flex-shrink: 0;
}

.stack-card__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.skill-chip {
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-xs);
  padding: 4px 10px;
  line-height: 1.4;
}

.skill-chip--core {
  background-color: var(--color-accent-subtle);
  border-color: var(--color-accent-border);
  color: var(--color-accent);
  font-weight: var(--font-weight-semibold);
}

/* ===== 模块 5：春招联系横幅闭环 ===== */
.contact-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-6);
  padding: var(--space-6) var(--space-8);
  background-color: var(--color-card);
  border-color: var(--color-border-strong);
}

.contact-banner__copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.contact-banner__title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.contact-banner__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.contact-banner__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  flex-shrink: 0;
}

/* ===== 响应式 ===== */
@media (max-width: 860px) {
  .hero-card {
    grid-template-columns: 1fr;
    gap: var(--space-6);
    padding: var(--space-6);
  }

  .intern-points {
    grid-template-columns: 1fr;
  }

  .contact-banner {
    flex-direction: column;
    align-items: flex-start;
    padding: var(--space-6);
  }
}

@media (max-width: 720px) {
  .project-grid,
  .stack-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .hero-card {
    padding: var(--space-5);
  }

  .hero-facts {
    grid-template-columns: 1fr;
    gap: var(--space-2);
  }

  .fact-tile {
    padding: var(--space-3);
  }

  .project-metrics {
    grid-template-columns: 1fr;
    gap: 6px;
  }

  .intern-card,
  .contact-banner {
    padding: var(--space-5);
  }
}

/* ===== 暖炭黑 Toast ===== */
.copy-toast-wrap {
  position: fixed;
  left: 50%;
  bottom: var(--space-6);
  transform: translateX(-50%);
  z-index: 250;
  pointer-events: none;
}

.copy-toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 16px;
  border-radius: var(--radius-sm);
  background-color: #191815;
  color: #fcfbf8;
  border: 1px solid #3b3831;
  box-shadow: var(--shadow-card-hover);
  font-size: var(--text-xs);
  font-weight: var(--font-weight-medium);
  white-space: nowrap;
}

[data-theme='dark'] .copy-toast {
  background-color: #25231f;
  color: #f3efe8;
  border-color: #423e37;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity var(--transition-fast), transform var(--transition-normal);
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

@media (prefers-reduced-motion: reduce) {
  .toast-enter-active,
  .toast-leave-active {
    transition: none;
  }
}

@media print {
  .copy-toast-wrap {
    display: none !important;
  }
}
</style>
