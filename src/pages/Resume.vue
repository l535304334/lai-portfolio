<script setup lang="ts">
/**
 * Resume — 2027 届春招在线简历（Portfolio v5.0，支持一键打印导出标准 A4 PDF）
 */
import { ref } from 'vue'
import { Printer, Copy, Check, Github, Mail, ExternalLink } from 'lucide-vue-next'
import { resume } from 'virtual:resume-content'

const copied = ref(false)

function printResume() {
  window.print()
}

async function copyEmail() {
  if (!resume?.email) return
  try {
    await navigator.clipboard.writeText(resume.email)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1800)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div v-if="resume" class="page resume-page">
    <div class="container container--narrow">
      <!-- 顶部操作栏（打印隐藏） -->
      <div class="resume-toolbar no-print">
        <span class="status-pill">
          <span class="status-pill__dot" aria-hidden="true"></span>
          {{ resume.callout || '2027 届春招' }}
        </span>
        <div class="resume-toolbar__actions">
          <button v-if="resume.email" type="button" class="btn btn--ghost btn--sm" @click="copyEmail">
            <Check v-if="copied" :size="14" aria-hidden="true" />
            <Copy v-else :size="14" aria-hidden="true" />
            <span>{{ copied ? '已复制邮箱' : '复制邮箱' }}</span>
          </button>
          <button type="button" class="btn btn--primary btn--sm" @click="printResume">
            <Printer :size="14" aria-hidden="true" />
            <span>打印 / 导出 PDF</span>
          </button>
        </div>
      </div>

      <!-- 简历主纸面 -->
      <article class="resume-sheet bento-card">
        <header class="resume-head">
          <div>
            <h1 class="resume-head__name">赖睿轩</h1>
            <p class="resume-head__role">{{ resume.target || resume.subtitle }}</p>
            <p v-if="resume.contactMeta" class="resume-head__meta mono">{{ resume.contactMeta }}</p>
          </div>
          <div class="resume-head__contact mono">
            <a v-if="resume.email" :href="`mailto:${resume.email}`" class="resume-contact-link">
              <Mail :size="13" aria-hidden="true" />
              <span>{{ resume.email }}</span>
            </a>
            <a
              v-if="resume.github"
              :href="resume.github"
              target="_blank"
              rel="noopener noreferrer"
              class="resume-contact-link"
            >
              <Github :size="13" aria-hidden="true" />
              <span>github.com/l535304334</span>
            </a>
          </div>
        </header>

        <!-- 教育背景 -->
        <section v-if="resume.education" class="resume-sec">
          <h2 class="resume-sec__title mono">教育背景</h2>
          <div class="resume-edu">
            <div>
              <strong>{{ resume.education.school }}</strong>
              <span class="resume-edu__major"> · {{ resume.education.major }}</span>
              <span v-if="resume.education.extra" class="resume-edu__extra"> · {{ resume.education.extra }}</span>
            </div>
            <span class="resume-date mono">{{ resume.education.period }}</span>
          </div>
        </section>

        <!-- 实习经历 -->
        <section v-if="resume.positions?.length" class="resume-sec">
          <h2 class="resume-sec__title mono">实习经历</h2>
          <div v-for="pos in resume.positions" :key="pos.title" class="resume-item">
            <div class="resume-item__head">
              <div>
                <h3 class="resume-item__title">{{ pos.title }}</h3>
                <p class="resume-item__sub">
                  {{ pos.org }}
                  <span v-if="pos.role"> · {{ pos.role }}</span>
                </p>
              </div>
              <span class="resume-date mono">{{ pos.date }}</span>
            </div>
            <p v-if="pos.project" class="resume-item__desc">项目：{{ pos.project }}</p>
            <ul class="resume-bullets">
              <li v-for="a in pos.achievements" :key="a">{{ a }}</li>
            </ul>
            <p v-if="pos.stack" class="resume-item__stack mono">技术栈：{{ pos.stack }}</p>
          </div>
        </section>

        <!-- 核心项目经历 -->
        <section v-if="resume.projects?.length" class="resume-sec">
          <h2 class="resume-sec__title mono">核心项目经历</h2>
          <div v-for="proj in resume.projects" :key="proj.title" class="resume-item">
            <div class="resume-item__head">
              <div class="resume-item__title-row">
                <h3 class="resume-item__title">{{ proj.title }}</h3>
                <span class="resume-item__type mono">{{ proj.type }}</span>
                <RouterLink
                  v-if="proj.slug"
                  :to="`/projects/${proj.slug}`"
                  class="resume-inline-link no-print"
                >
                  案卷
                </RouterLink>
                <a
                  v-if="proj.repo"
                  :href="proj.repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="resume-inline-link no-print"
                >
                  <ExternalLink :size="11" aria-hidden="true" />
                  <span>源码</span>
                </a>
              </div>
              <span class="resume-date mono">{{ proj.date }}</span>
            </div>
            <p v-if="proj.description" class="resume-item__desc">{{ proj.description }}</p>
            <ul class="resume-bullets">
              <li v-for="a in proj.achievements" :key="a">{{ a }}</li>
            </ul>
            <p v-if="proj.stack" class="resume-item__stack mono">技术栈：{{ proj.stack }}</p>
          </div>
        </section>

        <!-- 开源 AI Agent Skills -->
        <section v-if="resume.openSource?.length" class="resume-sec">
          <h2 class="resume-sec__title mono">开源 AI Agent Skills</h2>
          <div v-for="oss in resume.openSource" :key="oss.name" class="resume-oss">
            <div class="resume-item__head">
              <a
                :href="oss.repo"
                target="_blank"
                rel="noopener noreferrer"
                class="resume-oss__name mono"
              >
                {{ oss.name }}
              </a>
              <span class="resume-date mono">{{ oss.version }}</span>
            </div>
            <p class="resume-item__desc">{{ oss.summary }}</p>
          </div>
        </section>

        <!-- 核心能力与技术栈 -->
        <section v-if="resume.capabilities?.length" class="resume-sec">
          <h2 class="resume-sec__title mono">工程能力</h2>
          <ul class="resume-bullets">
            <li v-for="c in resume.capabilities" :key="c">{{ c }}</li>
          </ul>
        </section>

        <section v-if="resume.stackTags?.length" class="resume-sec">
          <h2 class="resume-sec__title mono">常用技术栈</h2>
          <div class="resume-tags">
            <span v-for="t in resume.stackTags" :key="t" class="tag">{{ t }}</span>
          </div>
        </section>
      </article>
    </div>
  </div>
</template>

<style scoped>
.resume-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-5);
}

.resume-toolbar__actions {
  display: flex;
  gap: var(--space-2);
}

.resume-sheet {
  padding: clamp(1.5rem, 1rem + 2vw, 2.75rem);
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
}

.resume-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding-bottom: var(--space-5);
  border-bottom: 1px solid var(--color-border-strong);
}

.resume-head__name {
  font-size: clamp(1.75rem, 1.4rem + 1vw, 2.25rem);
  margin-bottom: var(--space-1);
}

.resume-head__role {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-medium);
  color: var(--color-accent);
  margin-bottom: var(--space-2);
}

.resume-head__meta {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.resume-head__contact {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  font-size: var(--text-xs);
}

.resume-contact-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  color: var(--color-text-secondary);
}

.resume-contact-link:hover {
  color: var(--color-accent);
}

.resume-sec {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.resume-sec__title {
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: var(--tracking-micro);
  color: var(--color-accent);
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border);
}

.resume-edu {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.resume-edu__major {
  color: var(--color-text-secondary);
}

.resume-edu__extra {
  color: var(--color-text-muted);
}

.resume-item {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding-bottom: var(--space-4);
  border-bottom: 1px dashed var(--color-border);
}

.resume-item:last-child {
  padding-bottom: 0;
  border-bottom: none;
}

.resume-item__head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.resume-item__title-row {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.resume-item__title {
  font-size: var(--text-base);
  font-weight: var(--font-weight-semibold);
}

.resume-item__type {
  font-size: 11px;
  color: var(--color-text-muted);
}

.resume-inline-link {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 11px;
  font-family: var(--font-mono);
  color: var(--color-accent);
}

.resume-item__sub {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  margin-top: 2px;
}

.resume-date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.resume-item__desc {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
}

.resume-bullets {
  padding-left: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resume-bullets li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.resume-item__stack {
  font-size: 11px;
  color: var(--color-text-muted);
}

.resume-oss {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resume-oss__name {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
}

.resume-tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* 打印专用：干净紧凑的 A4 白底黑字 */
@media print {
  .resume-sheet {
    border: none !important;
    box-shadow: none !important;
    background: #ffffff !important;
    padding: 0 !important;
    gap: 12px !important;
  }

  .resume-head {
    border-bottom: 1.5px solid #222 !important;
    padding-bottom: 8px !important;
  }

  .resume-head__role,
  .resume-sec__title {
    color: #0369a1 !important;
  }

  .resume-sec {
    break-inside: avoid;
    gap: 6px !important;
  }

  .resume-item {
    break-inside: avoid;
    padding-bottom: 8px !important;
    border-bottom-color: #d4d4d8 !important;
  }

  .resume-bullets li,
  .resume-item__desc,
  .resume-edu__major,
  .resume-head__meta,
  .resume-date,
  .resume-item__stack {
    color: #333333 !important;
  }

  .tag {
    background: #f4f4f5 !important;
    border-color: #d4d4d8 !important;
    color: #111111 !important;
    padding: 1px 6px !important;
    font-size: 9px !important;
  }
}
</style>
