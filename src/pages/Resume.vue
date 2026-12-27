<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { resume } from 'virtual:resume-content'
import SlidingPill from '@/components/common/SlidingPill.vue'
import { useSound } from '@/composables/useSound'
import type { ResumeProjectEntry } from '@/types/resume'

type Lens = 'full' | 'backend' | 'ai'

const LENS_ITEMS: { value: Lens; label: string }[] = [
  { value: 'full', label: '完整视图' },
  { value: 'backend', label: 'Java 后端' },
  { value: 'ai', label: '全栈 · AI' },
]

const LENS_HINTS: Record<Lens, string> = {
  full: '完整视图：全部经历平铺展示，不做强调或淡化。',
  backend: 'Java 后端：强调并发锁序、事务、幂等与 Redis 限流；淡化小程序与跨端经历。',
  ai: '全栈 · AI：强调 Vue / Taro / TypeScript、DeepSeek Agent 与开源 Skill；淡化纯后端并发段。',
}

/**
 * 高亮词表集中在页面内，与简历 md 的措辞一一对应。
 * 渲染时先按词表切分原文、再逐段 escape，只有命中片段包一层 <mark class="lens-mark">，
 * 不会把 md 里的任何字符当作 HTML 执行。
 */
const BACKEND_PATTERNS: string[] = [
  '先订单后司机',
  '生成列唯一索引',
  'MySQL 8 SKIP LOCKED',
  '同一事务原子提交',
  '单活跃会话与单待答题项',
  'SKIP LOCKED',
  '加锁顺序',
  '事务提交后',
  '同一事务',
  '原子提交',
  '乐观锁',
  '幂等记录',
  '幂等',
  'WebSocket',
  '状态推送',
  '并发链路',
  'Redis',
  'HttpOnly',
  '会话隔离',
  '会话撤销',
  '接口限流',
  '单活跃会话',
  '单待答题项',
  '事务',
  '锁序',
  '限流',
]

const AI_PATTERNS: string[] = [
  'Page → Zustand Store → Service → CloudBase',
  'MODEL/LOCAL/FALLBACK',
  '3s 超时熔断',
  '三层 Prompt 分隔',
  'DeepSeek API',
  'Agent Skill',
  'Codex Skill',
  '3s 超时',
  '超时熔断',
  '自动切回本地',
  '9 个 AI 云函数',
  'AI 云函数',
  '滑动窗口限流',
  '字段白名单',
  '内容安全审核',
  '故障注入测试',
  '正负例回归',
  'msgSecCheck',
  'Serverless',
  'Taro 4.2',
  'Taro 4',
  'Vue 3.5',
  'Vue 3',
  'TypeScript',
  'DeepSeek',
  'BusAgent',
  'Agent',
  '云函数',
  'Prompt',
  'Zustand',
  'OpenID',
  'LinUCB',
  'Python',
  'SHA-256',
  '8 模式',
  'TS strict',
  '分层',
]

/** AI 视角下需要淡化的“纯后端并发段”：只按关键机制识别，避免误伤含 AI 内容的段落 */
const AI_FADED_BULLET_RE = /SKIP LOCKED|生成列唯一索引/

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function sortPatterns(patterns: string[]): string[] {
  return [...patterns].sort((a, b) => b.length - a.length)
}

function buildMatcher(patterns: string[]): RegExp | null {
  if (patterns.length === 0) return null
  return new RegExp(`(${sortPatterns(patterns).map(escapeRegExp).join('|')})`, 'g')
}

const BACKEND_MATCHER = buildMatcher(BACKEND_PATTERNS)
const AI_MATCHER = buildMatcher(AI_PATTERNS)

function plainText(value: string): string {
  return escapeHtml(value)
}

function highlight(value: string, patterns: RegExp | null): string {
  if (!patterns) return escapeHtml(value)
  const parts = value.split(patterns)
  return parts
    .map((part, index) => {
      if (part === '') return ''
      // split 带捕获组时，奇数下标为命中片段
      if (index % 2 === 1) return `<mark class="lens-mark">${escapeHtml(part)}</mark>`
      return escapeHtml(part)
    })
    .join('')
}

const lens = ref<Lens>(normalizeLens(useRoute().query.lens))
const route = useRoute()
const router = useRouter()
const { playSound } = useSound()

function normalizeLens(raw: unknown): Lens {
  const value = Array.isArray(raw) ? raw[0] : raw
  return value === 'backend' || value === 'ai' ? value : 'full'
}

function render(value: string): string {
  if (lens.value === 'backend') return highlight(value, BACKEND_MATCHER)
  if (lens.value === 'ai') return highlight(value, AI_MATCHER)
  return plainText(value)
}

function isProjectFaded(project: ResumeProjectEntry): boolean {
  if (lens.value !== 'backend') return false
  return project.slug === 'love-letter' || project.slug === 'interactive-quiz-system'
}

function isBulletFaded(achievement: string): boolean {
  if (lens.value === 'backend') return false
  if (lens.value !== 'ai') return false
  return AI_FADED_BULLET_RE.test(achievement)
}

function renderBullet(achievement: string, faded: boolean): string {
  return faded ? plainText(achievement) : render(achievement)
}

function renderProjectBullet(achievement: string, project: ResumeProjectEntry): string {
  return isProjectFaded(project) ? plainText(achievement) : render(achievement)
}

const lensHint = computed(() => LENS_HINTS[lens.value])

// 监听地址栏 / CommandBar 带来的 ?lens= 变化
watch(
  () => route.query.lens,
  (raw) => {
    const next = normalizeLens(raw)
    if (next !== lens.value) lens.value = next
  },
)

/**
 * 切换视角：同步 ?lens= 到地址栏（router.replace，不新增历史）。
 * router 的 scrollBehavior 默认会把页面滚回顶部，这里在导航完成后恢复原滚动位置，
 * 避免正在看项目经历时切换视角被弹回页首。
 */
async function onLensChange(value: string): Promise<void> {
  const next = normalizeLens(value)
  if (lens.value !== next) lens.value = next

  if (typeof window === 'undefined') return
  const savedY = window.scrollY
  const query = { ...route.query, lens: next }

  try {
    await router.replace({ path: route.path, query })
    await nextTick()
    window.scrollTo({ top: savedY, left: 0, behavior: 'instant' })
  } catch {
    // 地址栏同步失败时，视角高亮本身已在内存中生效
  }
}

const copied = ref(false)
let copiedTimer: number | null = null

function clearCopiedTimer(): void {
  if (copiedTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(copiedTimer)
    copiedTimer = null
  }
}

onBeforeUnmount(clearCopiedTimer)

const githubLabel = computed(() => {
  if (!resume?.github) return ''
  return resume.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
})

function printResume(): void {
  window.print()
}

async function copyEmail(): Promise<void> {
  if (!resume?.email) return
  try {
    await navigator.clipboard.writeText(resume.email)
    copied.value = true
    playSound('copy')
    clearCopiedTimer()
    copiedTimer = window.setTimeout(() => {
      copied.value = false
      copiedTimer = null
    }, 1600)
  } catch {
    copied.value = false
  }
}
</script>

<template>
  <div v-if="resume" class="resume container container--resume" :data-lens="lens">
    <div class="resume__toolbar no-print">
      <RouterLink to="/" class="btn btn--secondary resume__tool-btn">← 返回首页</RouterLink>

      <div class="resume__lens">
        <SlidingPill
          :model-value="lens"
          :items="LENS_ITEMS"
          aria-label="简历透视视角"
          size="md"
          tone="ink"
          @update:model-value="lens = $event as Lens"
          @change="onLensChange"
        />
      </div>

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

    <p class="resume__lens-hint no-print" aria-live="polite">{{ lensHint }}</p>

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
            <li
              v-for="a in pos.achievements"
              :key="a"
              :class="{ 'lens-faded': isBulletFaded(a) }"
              v-html="renderBullet(a, isBulletFaded(a))"
            />
          </ul>
          <p v-if="pos.stack" class="item__stack mono" v-html="render(pos.stack)" />
        </div>
      </section>

      <section v-if="resume.projects?.length" class="sec">
        <h2 class="sec__title">项目经历</h2>
        <div
          v-for="proj in resume.projects"
          :key="proj.title"
          class="item"
          :class="{ 'lens-faded': isProjectFaded(proj) }"
          :data-project="proj.slug"
        >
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
            <li
              v-for="a in proj.achievements"
              :key="a"
              :class="{ 'lens-faded': !isProjectFaded(proj) && isBulletFaded(a) }"
              v-html="renderProjectBullet(a, proj)"
            />
          </ul>
          <p
            v-if="proj.stack"
            class="item__stack mono"
            v-html="isProjectFaded(proj) ? plainText(proj.stack) : render(proj.stack)"
          />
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
          <p class="item__sub" v-html="render(oss.summary)" />
        </div>
      </section>

      <section v-if="resume.stackTags?.length" class="sec">
        <h2 class="sec__title">技术栈</h2>
        <p class="stack-text" v-html="render(resume.stackTags.join('、'))" />
      </section>
    </article>
  </div>
</template>

<style scoped>
.resume {
  --lens-mark-bg: rgba(30, 78, 61, 0.14);
  --lens-fade-opacity: 0.42;
}

:global([data-theme='dark']) .resume {
  --lens-mark-bg: rgba(110, 184, 155, 0.24);
}

.resume__toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-bottom: var(--space-2);
  font-size: var(--text-sm);
}

.resume__lens {
  display: flex;
  justify-content: center;
  flex: 1 1 auto;
  min-width: 0;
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

.resume__lens-hint {
  margin: 0 0 var(--space-4);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  line-height: 1.6;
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

/* 视角高亮：v-html 内容不带 scoped 属性，需要用 :deep 命中 */
:deep(.lens-mark) {
  background-color: var(--lens-mark-bg);
  color: var(--color-text-primary);
  border-radius: 2px;
  padding: 0 2px;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
  transition: background-color var(--transition-fast, 140ms ease);
}

/* 视角淡化：整卡（项目）或单条 bullet */
.lens-faded {
  opacity: var(--lens-fade-opacity);
  transition: opacity 220ms var(--ease-out, ease);
}

/* 整卡淡化时内部 bullet 不再重复叠乘透明度 */
.item.lens-faded .bullets li {
  opacity: 1;
}

.item__stack {
  font-size: 11px;
  color: var(--color-text-muted);
}

.item__stack :deep(.lens-mark) {
  background-color: transparent;
  color: var(--color-text-primary);
  padding: 0;
  font-weight: 600;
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

@media (max-width: 640px) {
  .resume__toolbar {
    align-items: center;
  }

  .resume__lens {
    order: 3;
    flex: 1 1 100%;
    padding-top: var(--space-1);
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
  .resume__toolbar,
  .resume__lens-hint {
    display: none !important;
  }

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
    font-size: 8.5pt !important;
    color: #444444 !important;
  }

  /* 打印时抹平视角差异：不淡化、不荧光笔、白底黑字（深色主题同样生效） */
  .lens-faded,
  .item.lens-faded,
  .item.lens-faded .bullets li {
    opacity: 1 !important;
  }

  :deep(.lens-mark),
  .item__stack :deep(.lens-mark) {
    background: transparent !important;
    background-color: transparent !important;
    color: #111111 !important;
    padding: 0 !important;
    border: 0 !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    font-weight: inherit !important;
    text-decoration: none !important;
  }
}
</style>
