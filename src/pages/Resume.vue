<script setup lang="ts">
import { computed, ref } from 'vue'
import { resume } from 'virtual:resume-content'

const copied = ref(false)

const githubLabel = computed(() => {
  if (!resume?.github) return ''
  return resume.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
})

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
    }, 1500)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div v-if="resume" class="resume container container--resume">
    <div class="resume__toolbar no-print">
      <RouterLink to="/" class="btn btn--secondary resume__tool-btn">← 返回首页</RouterLink>
      <div class="resume__actions">
        <button
          v-if="resume.email"
          type="button"
          class="btn btn--secondary resume__tool-btn resume__copy-btn"
          @click="copyEmail"
        >
          {{ copied ? '已复制邮箱' : '复制邮箱' }}
        </button>
        <button type="button" class="btn btn--primary resume__tool-btn" @click="printResume">打印 / 导出 PDF</button>
      </div>
    </div>

    <article class="sheet surface-card">
      <header class="sheet__head">
        <div>
          <h1 class="sheet__name">赖睿轩</h1>
          <p class="sheet__target">{{ resume.target || resume.subtitle }}</p>
          <p v-if="resume.contactMeta" class="sheet__meta">{{ resume.contactMeta }}</p>
        </div>
        <div class="sheet__contact mono">
          <a v-if="resume.email" :href="`mailto:${resume.email}`">{{ resume.email }}</a>
          <a
            v-if="resume.github"
            :href="resume.github"
            target="_blank"
            rel="noopener noreferrer"
          >{{ githubLabel }}</a>
        </div>
      </header>

      <section v-if="resume.education" class="sec">
        <h2 class="sec__title">教育背景</h2>
        <div class="row">
          <div>
            <strong>{{ resume.education.school }}</strong> · {{ resume.education.major }}
            <span v-if="resume.education.extra" class="muted"> · {{ resume.education.extra }}</span>
          </div>
          <span class="date mono">{{ resume.education.period }}</span>
        </div>
      </section>

      <section v-if="resume.positions?.length" class="sec">
        <h2 class="sec__title">实习经历</h2>
        <div v-for="pos in resume.positions" :key="pos.title" class="item">
          <div class="row">
            <div>
              <strong>{{ pos.title }}</strong>
              <span class="secondary"> · {{ pos.org }}</span>
            </div>
            <span class="date mono">{{ pos.date }}</span>
          </div>
          <p v-if="pos.project" class="item__sub">{{ pos.project }}<span v-if="pos.role">（{{ pos.role }}）</span></p>
          <ul class="bullets">
            <li v-for="a in pos.achievements" :key="a">{{ a }}</li>
          </ul>
          <p v-if="pos.stack" class="item__stack mono">{{ pos.stack }}</p>
        </div>
      </section>

      <section v-if="resume.projects?.length" class="sec">
        <h2 class="sec__title">项目经历</h2>
        <div v-for="proj in resume.projects" :key="proj.title" class="item">
          <div class="row">
            <div class="item__title-wrap">
              <strong>{{ proj.title }}</strong>
              <span class="muted"> · {{ proj.type }}</span>
              <a
                v-if="proj.repo"
                :href="proj.repo"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-link no-print"
              >源码</a>
            </div>
            <span class="date mono">{{ proj.date }}</span>
          </div>
          <ul class="bullets">
            <li v-for="a in proj.achievements" :key="a">{{ a }}</li>
          </ul>
          <p v-if="proj.stack" class="item__stack mono">{{ proj.stack }}</p>
        </div>
      </section>

      <section v-if="resume.openSource?.length" class="sec">
        <h2 class="sec__title">开源工具</h2>
        <div v-for="oss in resume.openSource" :key="oss.name" class="oss-row">
          <div class="row">
            <a :href="oss.repo" target="_blank" rel="noopener noreferrer" class="mono">
              <strong>{{ oss.name }}</strong>
            </a>
            <span class="date mono">{{ oss.version }}</span>
          </div>
          <p class="item__sub">{{ oss.summary }}</p>
        </div>
      </section>

      <section v-if="resume.stackTags?.length" class="sec">
        <h2 class="sec__title">技术栈</h2>
        <p class="stack-text">{{ resume.stackTags.join('、') }}</p>
      </section>
    </article>
  </div>
</template>

<style scoped>
.resume__toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-6);
  font-size: var(--text-sm);
}

.resume__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.resume__tool-btn {
  height: 2.125rem;
  padding: 0 var(--space-3);
  font-size: var(--text-xs);
}

.resume__copy-btn {
  min-width: 5.5rem;
}

.sheet {
  display: flex;
  flex-direction: column;
  gap: var(--space-6);
  padding: var(--space-8);
}

.sheet__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: var(--space-4);
  padding-bottom: var(--space-5);
  border-bottom: 1px solid var(--color-border-strong);
}

.sheet__name {
  font-size: var(--text-2xl);
  margin-bottom: 4px;
}

.sheet__target {
  font-size: var(--text-sm);
  color: var(--color-text-primary);
  margin-bottom: 4px;
}

.sheet__meta {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.sheet__contact {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: var(--text-xs);
  text-align: right;
  overflow-wrap: anywhere;
}

.sheet__contact a {
  color: var(--color-text-secondary);
}

.sheet__contact a:hover {
  color: var(--color-accent);
}

.sec {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.sec__title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: var(--text-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-accent);
  letter-spacing: 0.04em;
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-border-strong);
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

.date {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  white-space: nowrap;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-bottom: var(--space-3);
}

.item:last-child {
  padding-bottom: 0;
}

.item__title-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px;
}

.inline-link {
  margin-left: 6px;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.inline-link:hover {
  color: var(--color-accent);
}

.item__sub {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
}

.bullets {
  padding-left: var(--space-5);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.bullets li {
  list-style-type: disc;
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.62;
}

.item__stack {
  font-size: 11px;
  color: var(--color-text-muted);
}

.oss-row {
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.stack-text {
  font-size: var(--text-sm);
  color: var(--color-text-secondary);
  line-height: 1.7;
}

@media (max-width: 768px) {
  .sheet {
    padding: var(--space-6);
  }
}

@media (max-width: 560px) {
  .sheet {
    padding: var(--space-5);
    gap: var(--space-5);
  }

  .sheet__name {
    font-size: 1.5rem;
  }

  .sheet__contact {
    text-align: left;
  }
}

@media print {
  .sheet {
    gap: 12px !important;
    padding: 0 !important;
    background: #ffffff !important;
    border: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    color: #111111 !important;
  }

  .sec__title {
    font-size: 9.5pt !important;
    color: #111111 !important;
    border-bottom-color: #d4d4d4 !important;
    break-after: avoid;
  }

  .sheet__head {
    border-bottom: 1px solid #222222 !important;
    padding-bottom: 8px !important;
  }

  .sheet__name {
    font-size: 18pt !important;
    color: #111111 !important;
  }

  .sheet__target {
    font-size: 10.5pt !important;
    color: #111111 !important;
  }

  .row,
  .item strong {
    font-size: 10pt !important;
    color: #111111 !important;
  }

  .sheet__meta,
  .sheet__contact,
  .sheet__contact a,
  .muted,
  .secondary {
    font-size: 9pt !important;
    color: #444444 !important;
  }

  .sec {
    break-inside: avoid;
    gap: 6px !important;
  }

  .item {
    break-inside: avoid;
    padding-bottom: 6px !important;
  }

  .bullets li,
  .stack-text {
    font-size: 10pt !important;
    color: #333333 !important;
    orphans: 3;
    widows: 3;
  }

  .item__sub,
  .date {
    font-size: 9pt !important;
    color: #333333 !important;
  }

  .item__stack {
    font-size: 9.5pt !important;
    color: #444444 !important;
  }
}
</style>
