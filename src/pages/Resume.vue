<script setup lang="ts">
import { Printer } from 'lucide-vue-next'
import { resume } from 'virtual:resume-content'
import { useScrollReveal } from '@/composables/useScrollReveal'
import MarkdownContent from '@/components/project/MarkdownContent.vue'

// Phase 1: Scroll Reveal — resume header
const { target: resumeHeader } = useScrollReveal()
// Phase 7: 核心竞争力 callout 独立 reveal
const { target: resumeCallout } = useScrollReveal()

// 画布 resume-redesign.html 结构化对齐
// 存在 education 或 positions 时启用卡片布局，否则 fallback 到 Markdown 渲染
const hasStructured = !!(resume?.education || resume?.positions?.length)

// 解析技术栈字符串为标签数组（如 "Java 17 / Spring Boot 3.2 / ..." → ["Java 17", "Spring Boot 3.2", ...]）
function parseStackTags(stack?: string): string[] {
  if (!stack) return []
  return stack
    .split('/')
    .map((s) => s.trim())
    .filter(Boolean)
}

function downloadPdf() {
  window.print()
}
</script>

<template>
  <div v-if="resume" class="page">
    <div class="container container--narrow">
      <header ref="resumeHeader" class="page__header resume__header" data-reveal-direction="up">
        <p class="page__eyebrow mono">// 简历</p>
        <h1 class="page__title">{{ resume.title }}</h1>
        <p v-if="resume.subtitle" class="page__subtitle">{{ resume.subtitle }}</p>
        <button
          type="button"
          class="resume__download-btn"
          @click="downloadPdf"
        >
          <Printer :size="16" :stroke-width="1.75" aria-hidden="true" />
          <span>打印 / 另存为 PDF</span>
        </button>
      </header>

      <!-- Phase 7: 核心竞争力 callout（Accent Line Signature 3 第 3/3 配额） -->
      <div
        v-if="resume.callout"
        ref="resumeCallout"
        class="resume__callout"
        data-reveal-direction="up"
      >
        <span class="resume__callout-accent" aria-hidden="true"></span>
        <p class="resume__callout-text">{{ resume.callout }}</p>
      </div>

      <!-- ===== 结构化卡片布局 — 画布 resume-redesign.html 对齐 ===== -->
      <template v-if="hasStructured">
        <!-- 联系方式 -->
        <div v-if="resume.contact" class="resume__contact">
          <span class="resume__contact-item mono">{{ resume.contact }}</span>
          <span v-if="resume.contactMeta" class="resume__contact-meta mono">{{ resume.contactMeta }}</span>
        </div>

        <!-- 教育背景 -->
        <section v-if="resume.education" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 教育背景</p>
          </div>
          <div class="resume__card">
            <div class="resume__edu">
              <span class="resume__edu-school">{{ resume.education.school }}</span>
              <span class="resume__edu-sep" aria-hidden="true">·</span>
              <span class="resume__edu-major">{{ resume.education.major }}</span>
              <span class="resume__edu-sep" aria-hidden="true">·</span>
              <span class="resume__edu-period">{{ resume.education.period }}</span>
              <span v-if="resume.education.extra" class="resume__edu-extra">{{ resume.education.extra }}</span>
            </div>
          </div>
        </section>

        <!-- 实习经历 -->
        <section v-if="resume.positions?.length" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 实习经历</p>
          </div>
          <div
            v-for="pos in resume.positions"
            :key="pos.title"
            class="resume__card"
            :class="{ 'resume__card--featured': pos.featured }"
          >
            <div class="resume__pos-head">
              <h3 class="resume__pos-title">{{ pos.title }}</h3>
              <span class="resume__pos-org">{{ pos.org }}</span>
              <span class="resume__pos-date mono">{{ pos.date }}</span>
            </div>
            <p v-if="pos.project || pos.role" class="resume__pos-meta">
              <span v-if="pos.project"><span class="resume__label">项目</span>{{ pos.project }}</span>
              <span v-if="pos.role" class="resume__pos-role"><span class="resume__label">角色</span>{{ pos.role }}</span>
            </p>
            <ol class="resume__achievements">
              <li v-for="(item, i) in pos.achievements" :key="i">
                <span class="resume__achievement-num mono">{{ String(i + 1).padStart(2, '0') }}</span>
                <span class="resume__achievement-text">{{ item }}</span>
              </li>
            </ol>
            <div v-if="pos.stack" class="resume__stack">
              <span class="resume__stack-tags">
                <span
                  v-for="tag in parseStackTags(pos.stack)"
                  :key="tag"
                  class="resume__tag"
                >{{ tag }}</span>
              </span>
            </div>
          </div>
        </section>

        <!-- 项目经历 -->
        <section v-if="resume.projects?.length" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 项目经历</p>
          </div>
          <div
            v-for="proj in resume.projects"
            :key="proj.title"
            class="resume__card"
          >
            <div class="resume__proj-head">
              <h3 class="resume__proj-title">{{ proj.title }}</h3>
              <span class="resume__proj-type">{{ proj.type }}</span>
              <span class="resume__proj-date mono">{{ proj.date }}</span>
            </div>
            <p v-if="proj.description" class="resume__proj-desc">{{ proj.description }}</p>
            <ul class="resume__achievements resume__achievements--bullet">
              <li v-for="(item, i) in proj.achievements" :key="i">
                <span class="resume__achievement-bullet" aria-hidden="true">—</span>
                <span class="resume__achievement-text">{{ item }}</span>
              </li>
            </ul>
            <div v-if="proj.stack" class="resume__stack">
              <span class="resume__stack-tags">
                <span
                  v-for="tag in parseStackTags(proj.stack)"
                  :key="tag"
                  class="resume__tag"
                >{{ tag }}</span>
              </span>
            </div>
          </div>
        </section>

        <!-- 工程能力 -->
        <section v-if="resume.capabilities?.length" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 工程能力</p>
          </div>
          <div class="resume__cap-grid">
            <div v-for="(cap, i) in resume.capabilities" :key="i" class="resume__cap-item">
              <span class="resume__cap-text">{{ cap }}</span>
            </div>
          </div>
        </section>

        <!-- 技术栈标签 -->
        <section v-if="resume.stackTags?.length" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 项目使用技术栈</p>
          </div>
          <div class="resume__tags">
            <span
              v-for="tag in resume.stackTags"
              :key="tag"
              class="resume__tag"
            >{{ tag }}</span>
          </div>
        </section>

        <!-- 个人特质 -->
        <section v-if="resume.traits?.length" class="resume__section">
          <div class="resume__section-head">
            <p class="resume__section-eyebrow mono">// 个人特质</p>
          </div>
          <div class="resume__cap-grid">
            <div v-for="(trait, i) in resume.traits" :key="i" class="resume__cap-item">
              <span class="resume__cap-text">{{ trait }}</span>
            </div>
          </div>
        </section>
      </template>

      <!-- ===== Fallback: Markdown 渲染（结构化字段不存在时） ===== -->
      <div v-else class="resume__content">
        <MarkdownContent :html="resume.html" />
      </div>
    </div>
  </div>
</template>

<style scoped>
/* System as Artifact — Resume
 * 画布 resume-redesign.html 对齐：结构化卡片布局
 * Surface + Border + Inset Bevel 建立深度层次 */

/* ===== 下载按钮 ===== */
.resume__download-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-6);
  padding: var(--space-3) var(--space-5);
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-on-accent);
  background-color: var(--color-accent);
  border: 1px solid var(--color-accent);
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition:
    background-color var(--transition-fast) var(--ease-in-out),
    border-color var(--transition-fast) var(--ease-in-out);
}

.resume__download-btn:hover {
  background-color: var(--color-accent-strong);
  border-color: var(--color-accent-strong);
}

.resume__download-btn:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}

/* ===== 核心竞争力 callout — accent 左边线 + surface（本页唯一强调位） ===== */
.resume__callout {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--space-5);
  margin: 0 0 var(--space-10);
  padding: var(--space-5) var(--space-6);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.resume__callout-accent {
  display: block;
  width: 3px;
  height: 24px;
  background-color: var(--color-accent);
  border-radius: var(--radius-xs);
  flex-shrink: 0;
}

.resume__callout-text {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: var(--font-weight-medium);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-body);
  line-height: var(--leading-normal);
}

/* ===== 联系方式 ===== */
.resume__contact {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  margin-bottom: var(--space-10);
  padding-bottom: var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.resume__contact-item {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-mono);
}

.resume__contact-meta {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
}

/* ===== Section 通用 ===== */
.resume__section {
  margin-bottom: var(--space-10);
}

.resume__section-head {
  margin-bottom: var(--space-4);
}

.resume__section-eyebrow {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  letter-spacing: var(--tracking-mono);
  text-transform: uppercase;
}

/* ===== Card 通用 ===== */
.resume__card {
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-6);
  margin-bottom: var(--space-4);
}

.resume__card:last-child {
  margin-bottom: 0;
}

/* Featured card — 实习经历用 Amber 左边框强调 */
.resume__card--featured {
  border-left: 3px solid var(--color-accent);
}

/* ===== 教育背景 ===== */
.resume__edu {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2);
}

.resume__edu-school {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.resume__edu-major {
  font-size: var(--text-base);
  color: var(--color-text-secondary);
}

.resume__edu-period {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  font-family: var(--font-mono);
}

.resume__edu-sep {
  color: var(--color-text-muted);
}

.resume__edu-extra {
  width: 100%;
  font-size: var(--text-sm);
  color: var(--color-text-muted);
  margin-top: var(--space-1);
}

/* ===== 实习经历 ===== */
.resume__pos-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-3);
  margin-bottom: var(--space-3);
}

.resume__pos-title {
  font-size: var(--text-xl);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0;
}

.resume__pos-org {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.resume__pos-date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-left: auto;
}

.resume__pos-meta {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-4);
  line-height: var(--leading-normal);
}

.resume__pos-role {
  margin-left: var(--space-4);
}

.resume__label {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--color-accent);
  margin-right: var(--space-2);
  letter-spacing: var(--tracking-mono);
}

/* ===== 成就列表 ===== */
.resume__achievements {
  margin: 0 0 var(--space-4);
  padding: 0;
  list-style: none;
}

.resume__achievements li {
  display: flex;
  gap: var(--space-3);
  margin-bottom: var(--space-3);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

.resume__achievements li:last-child {
  margin-bottom: 0;
}

/* 编号成就（实习经历） */
.resume__achievement-num {
  flex: 0 0 auto;
  font-size: var(--text-xs);
  color: var(--color-accent);
  font-weight: var(--font-weight-medium);
  line-height: 1.6;
}

/* Bullet 成就（项目经历） */
.resume__achievement-bullet {
  flex: 0 0 auto;
  color: var(--color-text-muted);
  line-height: 1.6;
}

.resume__achievement-text {
  flex: 1 1 auto;
}

/* ===== 技术栈标签 ===== */
.resume__stack {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
}

.resume__stack-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* 技术栈标签 — 对齐全局 .tag 规范（保留类名以兼容打印样式） */
.resume__tag {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  padding: 3px var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background-color: var(--color-surface);
  color: var(--color-text-secondary);
  white-space: nowrap;
  letter-spacing: var(--tracking-mono);
  line-height: 1.5;
}

/* ===== 项目经历 ===== */
.resume__proj-head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-3);
  margin-bottom: var(--space-2);
}

.resume__proj-title {
  font-size: var(--text-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
  letter-spacing: var(--tracking-heading);
  margin: 0;
}

.resume__proj-type {
  font-size: var(--text-sm);
  color: var(--color-text-muted);
}

.resume__proj-date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  margin-left: auto;
}

.resume__proj-desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  margin-bottom: var(--space-3);
  line-height: var(--leading-normal);
}

/* ===== 能力/特质网格 ===== */
.resume__cap-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
}

.resume__cap-item {
  padding: var(--space-3) var(--space-4);
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: var(--leading-normal);
  letter-spacing: var(--tracking-body);
}

/* ===== 技术栈标签行 ===== */
.resume__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* ===== Fallback Markdown ===== */
.resume__content {
  margin-bottom: var(--space-12);
}

/* ===== 响应式 ===== */
@media (max-width: 640px) {
  .resume__callout {
    gap: var(--space-4);
    padding: var(--space-4) var(--space-5);
    margin-bottom: var(--space-8);
  }

  .resume__callout-text {
    font-size: var(--text-base);
  }

  .resume__cap-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .resume__card {
    padding: var(--space-4) var(--space-5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .resume__download-btn {
    transition: none;
  }
}
</style>

<!-- 打印样式：非 scoped，用于控制全局元素（NavBar / Footer / BackToTop） -->
<style>
@media print {
  /* 隐藏导航、页脚、回到顶部按钮、下载按钮和页面提示 */
  .nav,
  .footer,
  .back-to-top,
  .resume__header .page__eyebrow,
  .resume__header .page__subtitle,
  .resume__download-btn {
    display: none !important;
  }

  /* 简历内容紧凑排版 */
  .resume__contact,
  .resume__section {
    margin-bottom: 8pt !important;
  }

  /* callout 打印样式 — 保持可见但简化视觉 */
  .resume__callout {
    margin: 6pt 0 8pt !important;
    padding: 4pt 8pt !important;
    background: none !important;
    border: 1px solid #999 !important;
    border-radius: 2pt !important;
    box-shadow: none !important;
    break-inside: avoid;
  }

  .resume__callout-accent {
    background-color: #d97706 !important;
  }

  .resume__callout-text {
    font-size: 11pt !important;
    color: #000 !important;
  }

  /* 结构化卡片打印 */
  .resume__card {
    background: none !important;
    border: 1px solid #999 !important;
    box-shadow: none !important;
    break-inside: avoid;
    margin-bottom: 6pt !important;
  }

  .resume__card--featured {
    border-left: 2pt solid #d97706 !important;
    box-shadow: none !important;
  }

  .resume__cap-item {
    background: none !important;
    border: 1px solid #ccc !important;
    box-shadow: none !important;
    break-inside: avoid;
  }

  .resume__tag {
    border: 1px solid #ccc !important;
    color: #333 !important;
  }

  .resume__header .page__title {
    font-size: 18pt;
    margin-bottom: 4pt;
    border-bottom: 1.5pt solid #000;
    padding-bottom: 2pt;
  }

  .resume__pos-title,
  .resume__proj-title {
    break-after: avoid;
  }

  .resume__achievements li {
    break-inside: avoid;
  }

  /* 页面边缘 */
  @page {
    margin: 15mm 15mm;
  }
}
</style>
