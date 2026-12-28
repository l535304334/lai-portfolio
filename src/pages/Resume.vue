<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onUnmounted, ref, watch } from 'vue'
import { resume } from 'virtual:resume-content'
import { projectSummaries } from 'virtual:content'
import SlidingPill, { type PillItem } from '@/components/common/SlidingPill.vue'
import { useBriefMode } from '@/composables/useBriefMode'
import { ROLE_LENS_OPTIONS, useRoleLens } from '@/composables/useRoleLens'
import { useSound } from '@/composables/useSound'
import { isDemoKind, type DemoKind } from '@/types/demo'
import type { ResumeProjectEntry } from '@/types/resume'

/**
 * 视角状态来自全站唯一的 useRoleLens（顶栏 / CommandBar / 简历共用），
 * 地址栏 ?lens= 与 localStorage 的读写由 composable 负责，这里不再另起状态。
 * 标签直接取全站唯一的 ROLE_LENS_OPTIONS，与顶栏 / CommandBar 始终同文案；
 * value 与全站一致（all/backend/ai）。
 */
const LENS_ITEMS: PillItem[] = ROLE_LENS_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}))

/**
 * 高亮词表集中在页面内，与简历 md 的措辞一一对应。
 * 渲染时先按词表切分原文、再逐段 escape，只有命中片段包一层 <mark class="lens-mark">，
 * 不会把 md 里的任何字符当作 HTML 执行。
 */
const BACKEND_PATTERNS: string[] = [
  '先订单后司机',
  '生成列唯一索引',
  'SKIP LOCKED',
  '乐观锁',
  '原子提交',
  '幂等记录',
  '幂等',
  'HttpOnly',
  'Redis',
  '会话隔离',
  '接口限流',
  '单活跃会话',
  '单待答题项',
  '事务',
  '锁序',
  '限流',
  '提交后',
]

const AI_PATTERNS: string[] = [
  'Page → Zustand → Service → CloudBase',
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
  '故障注入测试',
  '正负例回归',
  'msgSecCheck',
  'Cholesky',
  'WebView2',
  'Android WebView',
  'IndexedDB',
  'ZIP Slip',
  'XXE',
  'Taro 4.2',
  'Taro 4',
  'Vue 3.5',
  'Vue 3',
  'TypeScript',
  'DeepSeek',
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

/** Java 后端视角下整项收暗的跨端项目：按项目自身技术栈判断，而不是写死 slug */
const BACKEND_PROJECT_SIGNAL = /\bJava\b|Spring|MySQL|Redis|MyBatis|JDBC|PostgreSQL|\bSQL\b/i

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

const { brief, toggleBrief } = useBriefMode()
const { lens, setLens } = useRoleLens()
const { playSound } = useSound()

/**
 * 30s 骨架：保留粗体锚点、读数、拉丁技术词与命中词表，其余修饰语淡化到 25%。
 * 骨架只改视觉权重，不删改任何原文，打印时会全部还原。
 */
const TECH_SOURCE = sortPatterns([...BACKEND_PATTERNS, ...AI_PATTERNS])
  .map(escapeRegExp)
  .join('|')

const READING_SOURCE =
  '[≤~≈]?\\d[\\d,.]*\\+?\\s*(?:万次|万|%|s|ms|MB|GB|pp|页面|业务|题|个|集合|项|维|轮|次|端|层|份|条|套|年|月|日|字)?(?:\\s*→\\s*\\d[\\d,.]*\\s*%?)?'

const BRIEF_KEEP_SOURCE = `(?:${READING_SOURCE})|(?:${TECH_SOURCE})|(?:[A-Za-z][A-Za-z0-9+#./_-]*(?:\\s+[A-Za-z][A-Za-z0-9+#./_-]*)*)`

function splitBullet(raw: string): { anchor: string; body: string } {
  const matched = /^\s*\*\*([^*]+)\*\*\s*[：:]?\s*([\s\S]*)$/.exec(raw)
  const anchor = matched?.[1]?.trim()
  if (!anchor) return { anchor: '', body: raw }
  return { anchor, body: matched?.[2] ?? '' }
}

/** 旧门禁读取 data-lens="full|backend|ai"；全站值为 all，这里只做展示层映射 */
const dataLens = computed(() => (lens.value === 'all' ? 'full' : lens.value))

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

function render(value: string): string {
  if (lens.value === 'backend') return highlight(value, BACKEND_MATCHER)
  if (lens.value === 'ai') return highlight(value, AI_MATCHER)
  return plainText(value)
}

function isProjectFaded(project: ResumeProjectEntry): boolean {
  if (lens.value !== 'backend') return false
  return !BACKEND_PROJECT_SIGNAL.test(`${project.title} ${project.type} ${project.stack ?? ''}`)
}

function isBulletFaded(achievement: string): boolean {
  return lens.value === 'ai' && AI_FADED_BULLET_RE.test(achievement)
}

/** 骨架形态下把正文切成“保留 / 淡化”两类片段，命中词仍按当前视角高亮 */
function renderBriefBody(body: string, allowMark: boolean): string {
  const re = new RegExp(BRIEF_KEEP_SOURCE, 'g')
  let html = ''
  let cursor = 0
  let matched: RegExpExecArray | null
  const emit = (text: string, keep: boolean): void => {
    if (!text) return
    const inner = allowMark ? render(text) : plainText(text)
    html += keep
      ? `<span class="brief-keep">${inner}</span>`
      : `<span class="brief-dim">${inner}</span>`
  }
  while ((matched = re.exec(body)) !== null) {
    if (matched[0] === '') {
      re.lastIndex += 1
      continue
    }
    if (matched.index > cursor) emit(body.slice(cursor, matched.index), false)
    emit(matched[0], true)
    cursor = matched.index + matched[0].length
  }
  if (cursor < body.length) emit(body.slice(cursor), false)
  return html
}

function renderBullet(achievement: string, allowMark: boolean): string {
  const { anchor, body } = splitBullet(achievement)
  const anchorHtml = anchor
    ? `<strong class="bullet__anchor">${allowMark ? render(anchor) : plainText(anchor)}</strong>`
    : ''
  const bodyHtml = body
    ? brief.value
      ? renderBriefBody(body, allowMark)
      : allowMark
        ? render(body)
        : plainText(body)
    : ''
  if (!anchor) return bodyHtml
  return `${anchorHtml}${bodyHtml ? '：' : ''}${bodyHtml}`
}

function renderProjectBullet(achievement: string, project: ResumeProjectEntry): string {
  return renderBullet(achievement, !isProjectFaded(project) && !isBulletFaded(achievement))
}

/** 与 DOM 渲染同一套命中规则，统计实际会被 <mark> 包住的片段数 */
function countMarks(value: string, matcher: RegExp | null): number {
  if (!matcher || !value) return 0
  const parts = value.replace(/\*\*/g, '').split(matcher)
  let total = 0
  for (let index = 1; index < parts.length; index += 2) {
    if (parts[index]) total += 1
  }
  return total
}

const markCount = computed(() => {
  const data = resume
  if (!data || lens.value === 'all') return 0
  const matcher = lens.value === 'backend' ? BACKEND_MATCHER : AI_MATCHER
  let total = 0

  for (const position of data.positions ?? []) {
    for (const achievement of position.achievements) {
      if (!isBulletFaded(achievement)) total += countMarks(achievement, matcher)
    }
    if (position.stack) total += countMarks(position.stack, matcher)
  }

  for (const project of data.projects ?? []) {
    if (isProjectFaded(project)) continue
    for (const achievement of project.achievements) {
      if (!isBulletFaded(achievement)) total += countMarks(achievement, matcher)
    }
    if (project.stack) total += countMarks(project.stack, matcher)
  }

  for (const openSource of data.openSource ?? []) {
    total += countMarks(openSource.summary, matcher)
  }

  if (data.stackTags?.length) total += countMarks(data.stackTags.join('、'), matcher)
  return total
})

const hintLabel = computed(() => {
  if (lens.value === 'backend') return '后端视角'
  if (lens.value === 'ai') return 'AI 视角'
  return '全览视角'
})

const lensHint = computed(() => {
  const base = `${hintLabel.value} · ${markCount.value} 处高亮`
  return brief.value ? `${base} · 修饰语已降噪` : base
})

function onLensSelect(value: string): void {
  setLens(value)
}

/** 项目 slug → 现场演练键，从项目数据（demoKey）读取，不在简历页重复写死 */
const demoByProject = new Map<string, DemoKind>()
for (const project of projectSummaries) {
  if (project.demoKey && isDemoKind(project.demoKey)) {
    demoByProject.set(project.slug, project.demoKey)
  }
}

function demoFor(project: ResumeProjectEntry): DemoKind | null {
  return project.slug ? demoByProject.get(project.slug) ?? null : null
}

const githubLabel = computed(() => {
  if (!resume?.github) return ''
  return resume.github.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')
})

const candidateName = computed(() => {
  const [name] = (resume?.title ?? '').split('·')
  return name?.trim() || '赖睿轩'
})

/** 纯文本导出只保留内容：去掉 md 标记、HTML 标签与列表前缀，链接保留可读地址 */
function stripInlineMarkdown(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1（$2）')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

const plainResumeText = computed(() => {
  const data = resume
  if (!data) return ''
  const clean = stripInlineMarkdown
  const blocks: string[] = []

  const contactParts = [
    data.email ? `邮箱 ${clean(data.email)}` : '',
    githubLabel.value ? `GitHub ${githubLabel.value}` : '',
  ].filter(Boolean)

  const header = [
    candidateName.value,
    data.subtitle ? clean(data.subtitle) : '',
    data.target ? clean(data.target) : '',
    contactParts.join(' ｜ '),
    data.contactMeta ? clean(data.contactMeta) : '',
  ].filter(Boolean)

  if (header.length > 0) blocks.push(header.join('\n'))

  if (data.education) {
    const education = data.education
    const parts = [education.school, education.major, education.extra, education.period]
      .filter((part): part is string => Boolean(part))
      .map(clean)
    blocks.push(`【教育背景】\n${parts.join(' · ')}`)
  }

  if (data.positions?.length) {
    const items = data.positions.map((position) => {
      const lines = [`${clean(position.title)} · ${clean(position.org)} ｜ ${clean(position.date)}`]
      const sub = [
        position.project ? clean(position.project) : '',
        position.role ? `（${clean(position.role)}）` : '',
      ]
        .filter(Boolean)
        .join('')
      if (sub) lines.push(sub)
      for (const achievement of position.achievements) lines.push(`• ${clean(achievement)}`)
      if (position.stack) lines.push(`技术栈：${clean(position.stack)}`)
      return lines.join('\n')
    })
    blocks.push(`【实习经历】\n${items.join('\n\n')}`)
  }

  if (data.projects?.length) {
    const items = data.projects.map((project) => {
      const lines = [
        `${clean(project.title)}${project.type ? ` · ${clean(project.type)}` : ''} ｜ ${clean(project.date)}`,
      ]
      for (const achievement of project.achievements) lines.push(`• ${clean(achievement)}`)
      if (project.stack) lines.push(`技术栈：${clean(project.stack)}`)
      return lines.join('\n')
    })
    blocks.push(`【项目经历】\n${items.join('\n\n')}`)
  }

  if (data.openSource?.length) {
    const items = data.openSource.map((openSource) => {
      return [
        `${clean(openSource.name)} ｜ ${clean(openSource.version)}`,
        clean(openSource.summary),
        clean(openSource.repo),
      ].join('\n')
    })
    blocks.push(`【开源工具】\n${items.join('\n\n')}`)
  }

  if (data.stackTags?.length) {
    blocks.push(`【技术栈】\n${data.stackTags.map(clean).join('、')}`)
  }

  return blocks.filter(Boolean).join('\n\n')
})

function printResume(): void {
  window.print()
}

/**
 * 写剪贴板：优先异步 Clipboard API；失败或不可用时退回离屏 textarea + execCommand，
 * 两者都失败才让页面打开手选面板，而不是静默无反馈。
 */
async function writeTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // 继续尝试降级路径
    }
  }
  let textarea: HTMLTextAreaElement | null = null
  try {
    textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    if (textarea?.parentNode) textarea.parentNode.removeChild(textarea)
  }
}

type CopyTarget = 'text' | 'email'

const copyState = ref<CopyTarget | null>(null)
const copyNotice = ref<{ tone: 'ok' | 'warn'; text: string } | null>(null)
const fallback = ref<{ label: string; text: string } | null>(null)
const fallbackField = ref<HTMLTextAreaElement | null>(null)
const fallbackDialogRef = ref<HTMLElement | null>(null)
let lastFocusedEl: HTMLElement | null = null
let previousBodyOverflow = ''

let copyTimer: ReturnType<typeof setTimeout> | null = null
let noticeTimer: ReturnType<typeof setTimeout> | null = null

function clearCopyTimers(): void {
  if (copyTimer !== null) {
    clearTimeout(copyTimer)
    copyTimer = null
  }
  if (noticeTimer !== null) {
    clearTimeout(noticeTimer)
    noticeTimer = null
  }
}

onBeforeUnmount(clearCopyTimers)

function showNotice(tone: 'ok' | 'warn', text: string): void {
  copyNotice.value = { tone, text }
  if (noticeTimer !== null) clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => {
    copyNotice.value = null
    noticeTimer = null
  }, 2600)
}

function markCopied(target: CopyTarget): void {
  copyState.value = target
  if (copyTimer !== null) clearTimeout(copyTimer)
  copyTimer = setTimeout(() => {
    copyState.value = null
    copyTimer = null
  }, 1800)
}

function announceCopied(target: CopyTarget, text: string): void {
  markCopied(target)
  showNotice('ok', text)
  playSound('copy')
}

async function openFallback(label: string, text: string): Promise<void> {
  if (!fallback.value) {
    lastFocusedEl =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
  }
  copyState.value = null
  fallback.value = { label, text }
  showNotice('warn', '剪贴板不可用，已打开手动复制面板')
  await nextTick()
  fallbackField.value?.focus()
  fallbackField.value?.select()
}

function closeFallback(): void {
  fallback.value = null
}

function fallbackFocusables(): HTMLElement[] {
  const root = fallbackDialogRef.value
  if (!root) return []
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  )
}

function onFallbackKeydown(event: KeyboardEvent): void {
  if (!fallback.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closeFallback()
    return
  }
  if (event.key !== 'Tab') return
  const focusables = fallbackFocusables()
  if (!focusables.length) return
  event.preventDefault()
  const current =
    document.activeElement instanceof HTMLElement ? focusables.indexOf(document.activeElement) : -1
  const step = event.shiftKey ? -1 : 1
  const nextIndex = (current + step + focusables.length) % focusables.length
  focusables[nextIndex]?.focus()
}

watch(
  () => fallback.value !== null,
  async (open) => {
    if (open) {
      window.addEventListener('keydown', onFallbackKeydown, true)
      previousBodyOverflow = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      await nextTick()
      fallbackField.value?.focus()
      fallbackField.value?.select()
    } else {
      window.removeEventListener('keydown', onFallbackKeydown, true)
      document.body.style.overflow = previousBodyOverflow
      previousBodyOverflow = ''
      await nextTick()
      const target = lastFocusedEl
      lastFocusedEl = null
      if (target?.isConnected) target.focus()
    }
  },
)

onUnmounted(() => {
  window.removeEventListener('keydown', onFallbackKeydown, true)
  if (fallback.value) {
    document.body.style.overflow = previousBodyOverflow
    previousBodyOverflow = ''
  }
  lastFocusedEl = null
})

function selectFallbackText(): void {
  fallbackField.value?.focus()
  fallbackField.value?.select()
}

async function copyEmail(): Promise<void> {
  if (!resume?.email) return
  const ok = await writeTextToClipboard(resume.email)
  if (!ok) {
    await openFallback('邮箱', resume.email)
    return
  }
  announceCopied('email', '邮箱已复制到剪贴板，可直接粘贴')
}

async function copyPlainResume(): Promise<void> {
  const text = plainResumeText.value
  if (!text) return
  const ok = await writeTextToClipboard(text)
  if (!ok) {
    await openFallback('纯文本简历', text)
    return
  }
  announceCopied('text', '纯文本简历已复制，可直接粘贴到微信 / 邮件 / BOSS / ATS')
}
</script>

<template>
  <div
    v-if="resume"
    class="resume container container--resume"
    :class="{ 'is-brief': brief }"
    :data-lens="dataLens"
    :data-role-lens="lens"
    :data-brief="brief ? 'true' : 'false'"
  >
    <div class="resume__toolbar no-print">
      <RouterLink to="/" class="btn btn--secondary resume__tool-btn resume__home-btn">← 首页</RouterLink>

      <div class="resume__lens">
        <SlidingPill
          :model-value="lens"
          :items="LENS_ITEMS"
          aria-label="简历与全站统一视角"
          size="md"
          tone="ink"
          role="group"
          @update:model-value="onLensSelect"
        />
      </div>

      <div class="resume__actions">
        <button
          type="button"
          class="btn btn--secondary resume__tool-btn resume__brief-btn"
          :class="{ 'is-on': brief }"
          :aria-pressed="brief"
          data-resume-brief-toggle
          @click="toggleBrief"
        >30s 骨架</button>
        <button
          type="button"
          class="btn btn--secondary resume__tool-btn resume__copy-text-btn"
          :class="{ 'is-copied': copyState === 'text' }"
          @click="copyPlainResume"
        >
          {{ copyState === 'text' ? '✓ 已复制纯文本' : '复制纯文本' }}
        </button>
        <button
          type="button"
          class="btn btn--primary resume__tool-btn resume__print-btn"
          @click="printResume"
        >导出 PDF</button>
      </div>
    </div>

    <p
      class="resume__lens-hint no-print"
      data-resume-hint
      :data-resume-highlight-count="markCount"
      aria-live="polite"
    >{{ lensHint }}</p>

    <article class="sheet surface-card">
      <header class="sheet__head">
        <div>
          <h1 class="sheet__name">赖睿轩</h1>
          <p class="sheet__target">{{ resume.target || resume.subtitle }}</p>
          <p v-if="resume.contactMeta" class="sheet__meta">{{ resume.contactMeta }}</p>
        </div>
        <div class="sheet__contact mono">
          <button
            v-if="resume.email"
            type="button"
            class="sheet__email"
            :class="{ 'is-copied': copyState === 'email' }"
            :aria-label="`点击复制邮箱 ${resume.email}`"
            @click="copyEmail"
          >{{ copyState === 'email' ? '✓ 已复制邮箱' : resume.email }}</button>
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
              v-html="renderBullet(a, !isBulletFaded(a))"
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
              <span class="item__links no-print">
                <RouterLink
                  v-if="proj.slug"
                  :to="`/projects/${proj.slug}`"
                  class="inline-link"
                >案卷 ↗</RouterLink>
                <RouterLink
                  v-if="demoFor(proj)"
                  :to="`/?demo=${demoFor(proj)}`"
                  class="inline-link"
                >演练 ↻</RouterLink>
                <a
                  v-if="proj.repo"
                  :href="proj.repo"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-link"
                >源码 ↗</a>
              </span>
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

    <p
      v-if="copyNotice"
      class="resume__toast no-print"
      :class="`resume__toast--${copyNotice.tone}`"
      role="status"
      aria-live="polite"
    >{{ copyNotice.text }}</p>

    <div
      v-if="fallback"
      class="resume__fallback no-print"
      @click.self="closeFallback"
      @keydown.esc="closeFallback"
    >
      <div
        ref="fallbackDialogRef"
        class="resume__fallback-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-fallback-title"
      >
        <p id="resume-fallback-title" class="resume__fallback-title">手动复制{{ fallback.label }}</p>
        <p class="resume__fallback-hint">当前环境不允许写入剪贴板，请全选下面的文本后自行复制。</p>
        <textarea
          ref="fallbackField"
          class="resume__fallback-text mono"
          readonly
          rows="10"
          aria-label="待复制的文本"
          :value="fallback.text"
        />
        <div class="resume__fallback-actions">
          <button type="button" class="btn btn--primary" @click="selectFallbackText">全选文本</button>
          <button type="button" class="btn btn--secondary" @click="closeFallback">关闭</button>
        </div>
      </div>
    </div>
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
  white-space: nowrap;
}

.resume__home-btn {
  min-width: 0;
}

.resume__brief-btn.is-on {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
  background: var(--color-brass-subtle);
}

.resume__copy-text-btn.is-copied {
  border-color: var(--color-accent-border);
  color: var(--color-accent);
}

.resume__lens-hint {
  margin: 0 0 var(--space-4);
  padding: 8px 12px;
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.6;
  border: 1px solid var(--color-border);
  border-left: 2px solid var(--color-brass);
  border-radius: var(--radius-sm, 6px);
  background: var(--color-brass-subtle);
  overflow-wrap: anywhere;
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

/* 邮箱点击即复制，不再唤起邮件客户端；内联“✓ 已复制”与 toast 双重反馈 */
.sheet__email {
  appearance: none;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: var(--color-text-secondary);
  text-align: inherit;
  cursor: pointer;
  text-decoration: underline dotted;
  text-decoration-color: var(--color-border-strong);
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}

.sheet__email:hover {
  color: var(--color-accent);
  text-decoration-color: var(--color-accent);
}

.sheet__email:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
  border-radius: 2px;
}

.sheet__email.is-copied {
  color: var(--color-accent);
  text-decoration: none;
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

.item__links {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 2px 10px;
  margin-left: 6px;
}

.inline-link {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  text-decoration: underline;
  text-decoration-color: var(--color-border-strong);
  text-underline-offset: 2px;
}

.inline-link:hover {
  color: var(--color-accent);
  text-decoration-color: var(--color-accent);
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

.bullets :deep(.bullet__anchor) {
  color: var(--color-text-primary);
  font-weight: var(--font-weight-semibold);
}

/* 30s 骨架：只把修饰语压到 25%，锚点 / 读数 / 技术词保持原对比度 */
.is-brief :deep(.brief-dim) {
  opacity: 0.25;
}

.is-brief :deep(.brief-keep) {
  opacity: 1;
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

.resume__toast {
  position: fixed;
  left: 50%;
  bottom: var(--space-6);
  z-index: 80;
  width: max-content;
  max-width: min(92vw, 30rem);
  transform: translateX(-50%);
  margin: 0;
  padding: 10px 14px;
  font-size: var(--text-xs);
  line-height: 1.5;
  text-align: center;
  color: var(--color-text-primary);
  background: var(--color-card, var(--color-surface));
  border: 1px solid var(--color-border-strong);
  border-left: 3px solid var(--color-accent);
  border-radius: var(--radius-md, 8px);
  box-shadow: var(--shadow-md, 0 8px 24px rgba(0, 0, 0, 0.18));
}

.resume__toast--warn {
  border-left-color: var(--color-danger);
}

.resume__fallback {
  position: fixed;
  inset: 0;
  z-index: 90;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background: rgba(20, 18, 14, 0.55);
}

.resume__fallback-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  width: min(100%, 36rem);
  max-height: min(84vh, 40rem);
  padding: var(--space-5);
  color: var(--color-text-primary);
  background: var(--color-card, var(--color-surface));
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-lg, 12px);
  box-shadow: var(--shadow-lg, 0 18px 48px rgba(0, 0, 0, 0.28));
}

.resume__fallback-title {
  font-size: var(--text-sm);
  font-weight: var(--font-weight-semibold);
}

.resume__fallback-hint {
  font-size: var(--text-xs);
  color: var(--color-text-secondary);
  line-height: 1.6;
}

.resume__fallback-text {
  flex: 1 1 auto;
  min-height: 10rem;
  width: 100%;
  padding: var(--space-3);
  font-size: var(--text-xs);
  line-height: 1.6;
  color: var(--color-text-primary);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm, 6px);
  resize: vertical;
}

.resume__fallback-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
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

  .resume__actions {
    width: 100%;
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

  .resume__actions .resume__tool-btn {
    flex: 1 1 auto;
  }
}

@media (prefers-reduced-motion: reduce) {
  .lens-faded,
  :deep(.lens-mark) {
    transition: none !important;
  }
}

@media print {
  .resume__toolbar,
  .resume__lens-hint,
  .resume__toast,
  .resume__fallback,
  .no-print {
    display: none !important;
  }

  .sheet {
    gap: 10px !important;
    padding: 0 !important;
    background: #ffffff !important;
    border: none !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    color: #111111 !important;
  }

  .sec {
    gap: 5px !important;
  }

  .sec__title {
    font-size: 9pt !important;
    color: #111111 !important;
    border-bottom-color: #d4d4d4 !important;
    break-after: avoid;
  }

  .sheet__head {
    /* 全局打印规则会隐藏所有 header 元素，这里把简历抬头显式还原 */
    display: flex !important;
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
  .sheet__email,
  .muted,
  .secondary {
    font-size: 9pt !important;
    color: #444444 !important;
  }

  .sheet__email {
    text-decoration: none !important;
  }

  .item {
    break-inside: avoid;
    padding-bottom: 5px !important;
  }

  .bullets li,
  .stack-text {
    font-size: 9.5pt !important;
    line-height: 1.45 !important;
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

  /* 打印永远输出完整正文：骨架淡化、锚点强调一并抹平 */
  :deep(.brief-dim),
  :deep(.brief-keep),
  .is-brief :deep(.brief-dim) {
    opacity: 1 !important;
  }

  .bullets :deep(.bullet__anchor) {
    color: #111111 !important;
    font-weight: 700 !important;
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
