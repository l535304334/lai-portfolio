<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { ArrowLeft, ArrowRight, Search, Terminal } from 'lucide-vue-next'
import { useCommandBar } from '@/composables/useCommandBar'
import { useBriefMode } from '@/composables/useBriefMode'
import { COMMAND_EVIDENCE, type EvidenceCommand } from '@/data/command-index'
import { SELF_PROMO_TEXT } from '@/data/self-promo'
import { DEMO_LABELS, isDemoKind, type DemoKind } from '@/types/demo'

interface Suggestion {
  id: string
  title: string
  meta: string
  to: string
}

interface SearchMatch {
  id: string
  title: string
  to: string
  meta?: string
  action: string
}

interface TerminalEntry {
  id: number
  input: string
  output?: string
  /** 以列表渲染的结构化输出（tldr 硬证据） */
  lines?: string[]
  matches?: SearchMatch[]
}

interface MatchRule {
  label: string
  pattern: RegExp
  targets: string[]
}

const route = useRoute()
const router = useRouter()
const { open } = useCommandBar()
const { setBrief } = useBriefMode()

const EMAIL = '535304334@qq.com'

/** tldr：4 条可核实的硬证据；数字均来自项目文档与证据索引 */
const TLDR_LINES: readonly string[] = [
  '江南出行：统一锁序 + SKIP LOCKED，并发抢单 0 死锁；三端隔离防超卖。',
  'BusAgent：3s 超时、关闭自动重试；异常回退本地比较并标注 MODEL / LOCAL / FALLBACK 来源。',
  '自适应刷题：7 维 LinUCB，72 万次离线仿真；默认 7.1% 低于随机 10.1%，调参后回到 8.9%。',
  '离线刷题：5,909 题库、4 层沙箱拦 6 类不可信导入；双端同核零外网，冷启 0.2s。',
]

/* ------------------------------------------------------------------ *
 * 路由目录：终端 ls / open / 关键词检索与推荐卡片共用同一份数据
 * ------------------------------------------------------------------ */
const ROUTE_LIST: readonly Suggestion[] = [
  {
    id: 'home',
    title: '首页',
    meta: '精选项目与工程方法，重新开始浏览',
    to: '/',
  },
  {
    id: 'jiangnan',
    title: '江南出行智慧服务平台',
    meta: '项目详情 · Java 后端 / 并发锁序 / BusAgent',
    to: '/projects/jiangnan-travel',
  },
  {
    id: 'adaptive',
    title: '自适应刷题系统',
    meta: '热门项目 · 7 维 LinUCB · 72 万次仿真',
    to: '/projects/adaptive-quiz-system',
  },
  {
    id: 'love',
    title: '两地 Love 微信小程序',
    meta: '项目详情 · 26 云函数 / 9 个 DeepSeek AI 云函数',
    to: '/projects/love-letter',
  },
  {
    id: 'interactive',
    title: '通用离线刷题系统',
    meta: '项目详情 · 双端同核 / 离线安全沙箱 / IndexedDB',
    to: '/projects/interactive-quiz-system',
  },
  {
    id: 'ai-engineering',
    title: '开源与 Agent Skills',
    meta: '8 模式报告工作流 · AI 治理矩阵',
    to: '/ai-engineering',
  },
  {
    id: 'resume',
    title: '在线简历',
    meta: '2027 届春招 · Java 后端 / 全栈 · AI 双视角 · 可打印',
    to: '/resume',
  },
  {
    id: 'resume-backend',
    title: '在线简历 · Java 后端视角',
    meta: '并发锁序 / 事务 / 幂等 / 乐观锁重点高亮',
    to: '/resume?lens=backend',
  },
  {
    id: 'about',
    title: '关于我',
    meta: '工程信条 · 项目跃迁时间轴 · 联系方式',
    to: '/about',
  },
]

const ROUTE_KEYWORDS: Record<string, readonly string[]> = {
  home: ['首页', 'home', '演练', 'demo', '实证台'],
  jiangnan: ['java', 'mysql', 'redis', 'busagent', 'lock', 'deadlock', '锁序', '派单', '超卖'],
  adaptive: ['java', 'mysql', 'python', 'linucb', 'cholesky', '推荐', '刷题', '算法'],
  love: ['love', 'deepseek', 'taro', 'miniprogram', '小程序', '云函数'],
  interactive: ['sandbox', 'webview', 'indexeddb', 'xxe', 'zip', '离线', '安全', '刷题'],
  'ai-engineering': ['ai', 'agent', 'skill', 'llm', '开源', '报告', '治理'],
  resume: ['cv', 'resume', 'pdf', '简历', '春招', 'java', 'mysql'],
  'resume-backend': ['backend', 'java', '并发', '锁序', '事务', '幂等', '乐观锁'],
  about: ['about', 'profile', 'contact', '关于', '信条', '时间轴', '简历'],
}

const DEFAULT_TARGETS = ['home', 'adaptive', 'jiangnan'] as const

/**
 * 旧版 404 的路径关键词规则。保留原有正则与目标顺序，
 * 保证既有门禁的关键词推荐仍命中同一组页面。
 */
const MATCH_RULES: readonly MatchRule[] = [
  {
    label: 'java / bus / car / driver / order',
    pattern: /\b(java|bus|car|driver|order|jiangnan)\b/i,
    targets: ['jiangnan', 'resume-backend'],
  },
  {
    label: 'ai / agent / skill / prompt / deepseek',
    pattern: /\b(ai|agent|skill|skills|prompt|deepseek|llm|agent-?skill)\b/i,
    targets: ['ai-engineering', 'jiangnan'],
  },
  {
    label: 'cv / pdf / resume / job',
    pattern: /\b(cv|pdf|resume|job|jobs|recruit|hire)\b/i,
    targets: ['resume', 'about'],
  },
  {
    label: 'about / me / profile',
    pattern: /\b(about|me|profile|contact|bio)\b/i,
    targets: ['about', 'resume'],
  },
  {
    label: 'love / letter',
    pattern: /\b(love|letter|miniprogram)\b/i,
    targets: ['love', 'ai-engineering'],
  },
]

const DEMO_KINDS: readonly DemoKind[] = ['lock', 'linucb', 'fallback', 'sandbox']

const decodedPath = computed(() => {
  try {
    return decodeURIComponent(route.fullPath)
  } catch {
    return route.fullPath
  }
})

const matchedRule = computed(
  () => MATCH_RULES.find((rule) => rule.pattern.test(decodedPath.value.toLowerCase())) ?? null,
)

const suggestions = computed<Suggestion[]>(() => {
  const ids: readonly string[] = matchedRule.value?.targets ?? DEFAULT_TARGETS
  return ids
    .map((id) => ROUTE_LIST.find((item) => item.id === id))
    .filter((item): item is Suggestion => item !== undefined)
})

function openSearch() {
  open()
}

function actionFor(to: string): string {
  if (to.startsWith('/projects/')) return '前往案卷 →'
  if (to.startsWith('/resume')) return '直达视角 →'
  if (to.startsWith('/?demo=') || to === '/') return '进入护栏 →'
  return '查看 →'
}

function evidenceTo(entry: EvidenceCommand): string {
  if (entry.demo) return `/?demo=${entry.demo}`
  if (entry.slug) return `/projects/${entry.slug}${entry.anchor ? `#${entry.anchor}` : ''}`
  return '/'
}

function routeMatch(item: Suggestion): SearchMatch {
  return {
    id: `route-${item.id}`,
    title: item.title,
    to: item.to,
    meta: item.meta,
    action: actionFor(item.to),
  }
}

/**
 * 关键词检索：先命中路由目录，再穿透技术证据索引。
 * 所有词必须以 AND 方式出现在同一条目里，避免无关结果。
 */
function searchMatches(query: string, limit = 8): SearchMatch[] {
  const normalized = query.trim().toLowerCase()
  if (!normalized) return []
  const tokens = normalized.split(/\s+/).filter(Boolean)

  const routeMatches = ROUTE_LIST.filter((item) => {
    const haystack = [
      item.id,
      item.title,
      item.meta,
      item.to,
      ...(ROUTE_KEYWORDS[item.id] ?? []),
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  }).map(routeMatch)

  const evidenceMatches = COMMAND_EVIDENCE.filter((entry) => {
    const haystack = [
      entry.id,
      entry.label,
      entry.description,
      entry.slug ?? '',
      entry.demo ?? '',
      ...entry.keywords,
    ]
      .join(' ')
      .toLowerCase()
    return tokens.every((token) => haystack.includes(token))
  }).map((entry) => {
    const to = evidenceTo(entry)
    return {
      id: `evidence-${entry.id}`,
      title: entry.label,
      to,
      meta: entry.description,
      action: actionFor(to),
    }
  })

  const seen = new Set<string>()
  const merged: SearchMatch[] = []
  for (const match of [...routeMatches, ...evidenceMatches]) {
    if (seen.has(match.id)) continue
    seen.add(match.id)
    merged.push(match)
    if (merged.length >= limit) break
  }
  return merged
}

/* ------------------------------------------------------------------ *
 * 交互终端
 * ------------------------------------------------------------------ */
const HELP_TEXT = [
  '可用命令：',
  '  help                                   显示本帮助',
  '  ls                                     列出全站路由',
  '  open <route>                           打开路由，如 open /resume 或 open resume-backend',
  '  demo <lock|linucb|fallback|sandbox>    打开首页演练台',
  '  tldr                                   4 条可核实的硬证据',
  '  hire                                   复制邮箱与 60 字自荐',
  '  brief                                  开启 30 秒速审并回到首页',
  '  clear                                  清空终端输出',
  '',
  '直接输入关键词（如 java / mysql / ai / cv）会实时匹配路由与技术证据。',
  '↑ / ↓ 翻阅命令历史，Enter 执行。',
].join('\n')

function formatRouteLines(): string {
  return ROUTE_LIST.map((item) => `${item.to.padEnd(36)} ${item.title}`).join('\n')
}

function formatDemoUsage(): string {
  return [
    '用法：demo <lock|linucb|fallback|sandbox>',
    '可选演练：',
    ...DEMO_KINDS.map((kind) => `  ${kind} — ${DEMO_LABELS[kind]}`),
  ].join('\n')
}

function normalizeOpenTarget(raw: string): string | null {
  const arg = raw.trim()
  if (!arg) return null

  const byId = ROUTE_LIST.find(
    (item) => item.id.toLowerCase() === arg.toLowerCase() || item.title === arg,
  )
  if (byId) return byId.to

  let target = arg
  if (!target.startsWith('/')) target = `/${target}`

  const pathPart = target.split(/[?#]/)[0] ?? ''
  const normalizedPath = pathPart.toLowerCase()
  const knownPaths = new Set(
    ROUTE_LIST.map((item) => (item.to.split(/[?#]/)[0] ?? '').toLowerCase()),
  )
  knownPaths.add('/')

  if (!knownPaths.has(normalizedPath)) return null
  return target
}

const entries = ref<TerminalEntry[]>([])
const commandHistory = ref<string[]>([])
const historyIndex = ref(-1)
const draftInput = ref('')
const showInitial = ref(true)
const input = ref('')
const inputRef = ref<HTMLInputElement | null>(null)
const screenRef = ref<HTMLElement | null>(null)
let entrySeq = 0

/* 复制反馈：与终端同色系的 aria-live 状态行，不打断输入 */
const feedback = ref('')
const feedbackError = ref(false)
let feedbackTimer: number | null = null

function setFeedback(message: string, tone: 'ok' | 'error' = 'ok') {
  if (feedbackTimer !== null) {
    window.clearTimeout(feedbackTimer)
    feedbackTimer = null
  }
  feedbackError.value = tone === 'error'
  if (feedback.value === message) {
    feedback.value = ''
    void nextTick(() => {
      feedback.value = message
    })
  } else {
    feedback.value = message
  }
  if (!message) return
  feedbackTimer = window.setTimeout(() => {
    feedback.value = ''
    feedbackError.value = false
    feedbackTimer = null
  }, 7000)
}

function clearFeedback() {
  if (feedbackTimer !== null) {
    window.clearTimeout(feedbackTimer)
    feedbackTimer = null
  }
  feedback.value = ''
  feedbackError.value = false
}

/** 优先异步剪贴板，权限不可用时降级到离屏 textarea */
async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 剪贴板权限拒绝或非安全上下文：走下方降级
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-9999px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  } catch {
    return false
  }
}

const trimmedInput = computed(() => input.value.trim())

const isCommandInput = computed(() =>
  /^(help|ls|clear|open|demo|tldr|hire|brief)(\s|$)/i.test(trimmedInput.value),
)

const liveMatches = computed<SearchMatch[]>(() => {
  if (!trimmedInput.value || isCommandInput.value) return []
  return searchMatches(trimmedInput.value, 6)
})

watch(liveMatches, (matches) => {
  if (matches.length > 0) scrollScreenToBottom()
})

function focusInput() {
  if (typeof window !== 'undefined' && window.getSelection()?.toString()) return
  inputRef.value?.focus()
}

function scrollScreenToBottom() {
  void nextTick(() => {
    const screen = screenRef.value
    if (screen) screen.scrollTop = screen.scrollHeight
  })
}

function recordHistory(command: string) {
  if (commandHistory.value[commandHistory.value.length - 1] !== command) {
    commandHistory.value.push(command)
  }
  historyIndex.value = -1
}

function clearScreen() {
  entries.value = []
  showInitial.value = false
  clearFeedback()
}

function runCommand(raw: string) {
  const command = raw.trim()
  if (!command) return

  if (command.toLowerCase() === 'clear') {
    recordHistory(command)
    clearScreen()
    scrollScreenToBottom()
    return
  }

  recordHistory(command)
  draftInput.value = ''
  historyIndex.value = -1

  const lower = command.toLowerCase()
  const entry: TerminalEntry = { id: ++entrySeq, input: command }

  if (lower === 'help') {
    entry.output = HELP_TEXT
  } else if (lower === 'ls') {
    entry.output = formatRouteLines()
    entry.matches = ROUTE_LIST.map(routeMatch)
  } else if (lower === 'open' || lower.startsWith('open ')) {
    const arg = command.slice(4).trim()
    const target = normalizeOpenTarget(arg)
    if (!target) {
      entry.output = `未找到路由：${arg || '（空）'}\n输入 ls 查看全站路由，或输入 help 查看帮助。`
    } else {
      entry.output = `→ 正在打开 ${target}`
      entry.matches = [
        {
          id: `open-${target}`,
          title: `打开 ${target}`,
          to: target,
          action: '前往 →',
        },
      ]
      entries.value.push(entry)
      scrollScreenToBottom()
      void router.push(target).catch(() => undefined)
      return
    }
  } else if (lower === 'demo' || lower.startsWith('demo ')) {
    const arg = command.slice(4).trim().toLowerCase()
    if (!isDemoKind(arg)) {
      entry.output = formatDemoUsage()
    } else {
      const to = `/?demo=${arg}`
      entry.output = `→ 正在打开演练：${DEMO_LABELS[arg]}（${to}）`
      entry.matches = [
        {
          id: `demo-${arg}`,
          title: `${DEMO_LABELS[arg]} · 演练台`,
          to,
          action: '进入护栏 →',
        },
      ]
      entries.value.push(entry)
      scrollScreenToBottom()
      void router.push({ path: '/', query: { demo: arg } }).catch(() => undefined)
      return
    }
  } else if (lower === 'tldr') {
    entry.lines = [...TLDR_LINES]
  } else if (lower === 'hire') {
    entry.output = `邮箱：${EMAIL}\n自荐：${SELF_PROMO_TEXT}`
    entries.value.push(entry)
    scrollScreenToBottom()
    setFeedback('')
    void copyText(`${EMAIL}\n${SELF_PROMO_TEXT}`).then((ok) => {
      setFeedback(
        ok ? '已复制邮箱 + 60 字自荐' : `复制失败，请手动复制：${EMAIL}`,
        ok ? 'ok' : 'error',
      )
    })
    return
  } else if (lower === 'brief') {
    entry.output = '→ 已开启 30s 速审，正在返回首页。'
    entries.value.push(entry)
    scrollScreenToBottom()
    try {
      setBrief(true)
    } catch {
      // 存储不可用时仍通过下方路由查询参数进入速审态
    }
    void router.push({ path: '/', query: { mode: 'brief' } }).catch(() => undefined)
    return
  } else {
    const matches = searchMatches(command, 8)
    entry.matches = matches
    entry.output =
      matches.length > 0
        ? `匹配到 ${matches.length} 个入口，点击芯片直达：`
        : '没有匹配到路由或技术证据。输入 help 查看命令，或试试 java / mysql / ai / cv。'
  }

  entries.value.push(entry)
  scrollScreenToBottom()
}

function runFromInput() {
  const command = input.value.trim()
  if (!command) return
  runCommand(command)
  input.value = ''
  historyIndex.value = -1
  draftInput.value = ''
}

function quickRun(command: string) {
  input.value = ''
  historyIndex.value = -1
  draftInput.value = ''
  runCommand(command)
  focusInput()
}

function onInput() {
  historyIndex.value = -1
}

function navigateHistory(direction: -1 | 1) {
  const history = commandHistory.value
  if (history.length === 0) return

  if (historyIndex.value === -1) {
    if (direction === 1) return
    draftInput.value = input.value
    historyIndex.value = history.length - 1
  } else {
    const next = historyIndex.value + direction
    if (next < 0) {
      historyIndex.value = -1
      input.value = draftInput.value
      return
    }
    historyIndex.value = next >= history.length ? history.length - 1 : next
  }

  input.value = history[historyIndex.value] ?? ''
}

function handleKeydown(event: KeyboardEvent) {
  if (event.isComposing) return
  if (event.key === 'Enter') {
    event.preventDefault()
    runFromInput()
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    navigateHistory(-1)
  } else if (event.key === 'ArrowDown') {
    event.preventDefault()
    navigateHistory(1)
  }
}

onBeforeUnmount(() => {
  if (feedbackTimer !== null) window.clearTimeout(feedbackTimer)
  feedbackTimer = null
})
</script>

<template>
  <section class="nf container" aria-labelledby="nf-title">
    <p class="nf__eyebrow mono">
      <Terminal :size="14" aria-hidden="true" />
      HTTP 404 · ROUTE NOT FOUND
    </p>

    <div class="nf__top">
      <div class="nf__hero">
        <p class="nf__code" aria-hidden="true">404</p>
        <h1 id="nf-title" class="nf__title">路由未命中 · 404</h1>
        <p class="nf__text">
          这个地址不在站点路由表里。下方是可能想去的页面，终端接受命令与关键词检索。
        </p>
        <div class="nf__actions">
          <RouterLink to="/" class="btn btn--primary nf__home">
            <ArrowLeft :size="16" aria-hidden="true" />
            返回实证台
          </RouterLink>
          <button type="button" class="btn btn--secondary nf__search" @click="openSearch">
            <Search :size="16" aria-hidden="true" />
            全局检索
          </button>
        </div>
      </div>

      <section class="nf__diag" aria-label="HTTP 诊断终端" data-terminal>
        <header class="nf__diag-bar" aria-hidden="true">
          <span class="nf__dots"><i /><i /><i /></span>
          <span class="nf__diag-path mono">guest@lai-portfolio: ~ — 404</span>
        </header>

        <div
          ref="screenRef"
          class="nf__screen"
          role="log"
          aria-live="polite"
          aria-label="HTTP 诊断输出"
          tabindex="0"
          data-404-screen
          data-404-output
          @click="focusInput"
        >
          <pre v-if="showInitial" class="nf__initial"><code><span class="nf__cmd">$ curl -i https://lai-portfolio-xi.vercel.app{{ route.fullPath }}</span>{{ '\n' }}<span class="nf__status">HTTP/1.1 404 Not Found</span>{{ '\n' }}<span class="nf__header">x-suggestion: matching routes found below</span></code></pre>

          <div v-for="entry in entries" :key="entry.id" class="nf__entry" data-404-entry>
            <p class="nf__line">
              <span class="nf__prompt">guest@lai-portfolio:~$</span>
              <span class="nf__input">{{ entry.input }}</span>
            </p>
            <pre v-if="entry.output" class="nf__output"><code>{{ entry.output }}</code></pre>
            <ul v-if="entry.lines?.length" class="nf__out-list" data-tldr-list>
              <li
                v-for="(line, lineIndex) in entry.lines"
                :key="lineIndex"
                class="nf__out-item"
                data-tldr-item
              >
                {{ line }}
              </li>
            </ul>
            <div v-if="entry.matches?.length" class="nf__chips">
              <RouterLink
                v-for="match in entry.matches"
                :key="match.id"
                :to="match.to"
                class="nf__chip"
                data-404-chip
                :data-route="match.to"
              >
                {{ match.title }}
                <span aria-hidden="true">→</span>
              </RouterLink>
            </div>
          </div>

          <div v-if="liveMatches.length > 0" class="nf__live" aria-live="polite" data-404-live>
            <p class="nf__live-label">
              <span class="nf__prompt">guest@lai-portfolio:~$</span>
              <span class="nf__live-query">{{ trimmedInput }}</span>
              <span class="nf__live-suffix"> · 实时匹配 {{ liveMatches.length }} 条</span>
            </p>
            <div class="nf__chips">
              <RouterLink
                v-for="match in liveMatches"
                :key="match.id"
                :to="match.to"
                class="nf__chip"
                data-404-chip
                :data-route="match.to"
              >
                {{ match.title }}
                <span aria-hidden="true">→</span>
              </RouterLink>
            </div>
          </div>
        </div>

        <form class="nf__prompt-line" data-404-form @submit.prevent="runFromInput">
          <label class="nf__prompt-label" for="nf-input">
            <span class="nf__prompt">guest@lai-portfolio:~$</span>
            <span class="nf__caret" aria-hidden="true">{{ input ? '' : '_' }}</span>
            <span class="nf__sr-only">输入终端命令或关键词</span>
          </label>
          <input
            id="nf-input"
            ref="inputRef"
            v-model="input"
            class="nf__input-field"
            name="terminal-input"
            type="text"
            autocomplete="off"
            autocapitalize="off"
            autocorrect="off"
            spellcheck="false"
            enterkeyhint="go"
            placeholder="输入 help 或 tldr"
            aria-describedby="nf-terminal-hint"
            data-404-input
            @keydown="handleKeydown"
            @input="onInput"
          />
        </form>

        <p
          class="nf__feedback"
          :class="{ 'is-visible': feedback !== '', 'is-error': feedbackError }"
          data-term-feedback
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {{ feedback }}
        </p>

        <div class="nf__quick" role="group" aria-label="快捷指令">
          <span class="nf__quick-label">快捷指令</span>
          <button
            type="button"
            class="nf__quick-btn"
            data-404-quick="tldr"
            data-term-cmd="tldr"
            @click="quickRun('tldr')"
          >
            tldr
          </button>
          <button
            type="button"
            class="nf__quick-btn"
            data-404-quick="demo lock"
            data-term-cmd="demo lock"
            @click="quickRun('demo lock')"
          >
            demo lock
          </button>
          <button
            type="button"
            class="nf__quick-btn"
            data-404-quick="ls"
            data-term-cmd="ls"
            @click="quickRun('ls')"
          >
            ls
          </button>
          <button
            type="button"
            class="nf__quick-btn"
            data-404-quick="hire"
            data-term-cmd="hire"
            @click="quickRun('hire')"
          >
            hire
          </button>
        </div>

        <p id="nf-terminal-hint" class="nf__sr-only">
          输入 help 查看命令，Enter 执行，上下方向键翻阅历史；tldr 给出四条硬证据，hire
          复制邮箱与 60 字自荐，brief 开启 30 秒速审并回到首页，任意关键词实时检索。
        </p>
      </section>
    </div>

    <section class="nf__suggest" aria-labelledby="nf-suggest-title">
      <div class="nf__suggest-head">
        <p class="nf__suggest-eyebrow mono">MATCHED ROUTES</p>
        <h2 id="nf-suggest-title" class="nf__suggest-title">
          可能想去的页面 <span class="nf__count">({{ suggestions.length }})</span>
        </h2>
        <p class="nf__suggest-note">
          <template v-if="matchedRule">
            <code>{{ matchedRule.label }}</code> 匹配；也可以回到首页或打开搜索。
          </template>
          <template v-else>
            没匹配到专属入口，先给出 3 个默认推荐；也可以直接在终端输入关键词检索。
          </template>
        </p>
      </div>

      <ul class="nf__suggest-list" role="list">
        <li
          v-for="(item, index) in suggestions"
          :key="item.id"
          class="nf__suggest-cell"
        >
          <RouterLink :to="item.to" class="nf__suggest-item" :data-suggestion="item.id">
            <span class="nf__suggest-idx">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="nf__suggest-body">
              <span class="nf__suggest-name">{{ item.title }}</span>
              <span class="nf__suggest-meta">{{ item.meta }}</span>
            </span>
            <span class="nf__suggest-go">
              {{ actionFor(item.to) }}
              <ArrowRight :size="14" aria-hidden="true" />
            </span>
          </RouterLink>
        </li>
      </ul>
    </section>

    <footer class="nf__footer">
      <p>
        依然找不到？<RouterLink to="/about">去关于页联系我</RouterLink>，或查看
        <a
          href="https://github.com/l535304334"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub 源码 ↗
        </a>
      </p>
    </footer>
  </section>
</template>

<style scoped>
.nf {
  min-height: 70vh;
  padding-block: clamp(2rem, 5vw, 4.5rem) var(--space-16);
}

.nf__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  margin: 0 0 var(--space-6);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-danger-border);
  border-radius: 999px;
  background: var(--color-danger-bg);
  color: var(--color-danger);
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  line-height: 1.4;
}

.nf__top {
  display: grid;
  grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.08fr);
  gap: clamp(1.5rem, 4vw, 3.5rem);
  align-items: start;
}

.nf__hero {
  min-width: 0;
  padding-top: var(--space-3);
}

.nf__code {
  margin: 0 0 calc(var(--space-2) * -1);
  color: var(--color-ink);
  font-family: var(--font-mono);
  font-size: clamp(4.5rem, 10vw, 8rem);
  font-weight: 500;
  line-height: 0.82;
  letter-spacing: -0.06em;
  opacity: 0.14;
  user-select: none;
}

.nf__title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.85rem, 3.6vw, 2.7rem);
  font-weight: var(--font-weight-semibold);
  line-height: 1.16;
  letter-spacing: -0.02em;
}

.nf__text {
  max-width: 34rem;
  margin: var(--space-4) 0 0;
  color: var(--color-text-secondary);
  font-size: 1rem;
  line-height: 1.85;
}

.nf__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.nf__actions .btn {
  min-height: 44px;
}

/* ------------------------------------------------------------------ *
 * 诊断终端：固定暖黑仪器面，与页面暖铜/松绿/赤陶同色系
 * ------------------------------------------------------------------ */
.nf__diag {
  --term-bg: #161512;
  --term-panel: #1d1b17;
  --term-border: rgba(243, 239, 232, 0.12);
  --term-text: #ece6da;
  --term-muted: #b7afa1;
  --term-dim: #857e71;
  --term-green: #7fc4a7;
  --term-red: #e39581;
  --term-amber: #dfb05c;

  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--term-border);
  border-radius: var(--radius-lg);
  background: var(--term-bg);
  color: var(--term-text);
  box-shadow:
    0 20px 48px rgba(19, 19, 17, 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.05);
}

.nf__diag-bar {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--term-border);
  background: var(--term-panel);
}

.nf__dots {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 6px;
}

.nf__dots i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #48433a;
}

.nf__dots i:first-child {
  background: var(--term-red);
}

.nf__dots i:nth-child(2) {
  background: var(--term-amber);
}

.nf__dots i:nth-child(3) {
  background: var(--term-green);
}

.nf__diag-path {
  min-width: 0;
  overflow: hidden;
  color: var(--term-muted);
  font-size: 0.72rem;
  letter-spacing: 0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nf__screen {
  min-height: 260px;
  max-height: 430px;
  overflow-x: hidden;
  overflow-y: auto;
  padding: var(--space-4) var(--space-5);
  color: var(--term-text);
  font-family: var(--font-mono);
  font-size: 0.82rem;
  line-height: 1.7;
  cursor: text;
  overscroll-behavior: contain;
  scrollbar-color: #48433a transparent;
  scrollbar-width: thin;
}

.nf__screen:focus-visible {
  outline: 2px solid var(--term-green);
  outline-offset: -2px;
}

.nf__screen::-webkit-scrollbar {
  width: 8px;
}

.nf__screen::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: #3b372f;
}

.nf__screen pre {
  margin: 0;
  font: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.nf__initial {
  padding-bottom: var(--space-1);
}

.nf__cmd {
  color: var(--term-text);
}

.nf__status {
  color: var(--term-red);
  font-weight: 600;
}

.nf__header {
  color: var(--term-muted);
}

.nf__entry {
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px dashed rgba(243, 239, 232, 0.1);
}

.nf__line {
  display: flex;
  flex-wrap: wrap;
  gap: 0 0.7ch;
  margin: 0;
}

.nf__prompt {
  flex: 0 0 auto;
  color: var(--term-green);
  white-space: nowrap;
}

.nf__input {
  color: var(--term-text);
  overflow-wrap: anywhere;
}

.nf__output {
  margin-top: 0.15rem;
  color: var(--term-muted);
}

.nf__out-list {
  display: grid;
  gap: 0.5rem;
  margin: 0.4rem 0 0;
  padding: 0;
  list-style: none;
}

.nf__out-item {
  position: relative;
  margin: 0;
  padding-left: 1.05rem;
  color: var(--term-text);
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.nf__out-item::before {
  content: '';
  position: absolute;
  left: 0.15rem;
  top: 0.62em;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--term-green);
}

.nf__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.nf__chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.22rem 0.6rem;
  border: 1px solid var(--term-border);
  border-radius: 999px;
  background: rgba(243, 239, 232, 0.055);
  color: var(--term-text);
  font-size: 0.75rem;
  line-height: 1.5;
  text-decoration: none;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out),
    color var(--duration-fast) var(--ease-out);
}

.nf__chip:hover {
  border-color: var(--term-green);
  background: rgba(127, 196, 167, 0.14);
  color: #ffffff;
}

.nf__chip:focus-visible {
  outline: 2px solid var(--term-green);
  outline-offset: 2px;
}

.nf__live {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px dashed rgba(243, 239, 232, 0.1);
}

.nf__live-label {
  margin: 0;
  color: var(--term-muted);
  font-size: 0.78rem;
  line-height: 1.7;
}

.nf__live-query {
  color: var(--term-amber);
}

.nf__live-suffix {
  color: var(--term-muted);
}

.nf__prompt-line {
  display: flex;
  align-items: center;
  gap: 0.7ch;
  padding: var(--space-2) var(--space-5) var(--space-3);
  border-top: 1px solid var(--term-border);
  background: var(--term-panel);
  font-family: var(--font-mono);
  font-size: 0.82rem;
  line-height: 1.7;
}

.nf__prompt-line:focus-within {
  box-shadow: inset 2px 0 0 var(--term-green);
}

.nf__prompt-label {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 0.5ch;
  min-width: 0;
}

.nf__caret {
  color: var(--term-green);
  animation: nf-blink 1.1s steps(1) infinite;
}

.nf__input-field {
  flex: 1 1 8rem;
  min-width: 0;
  width: 100%;
  padding: 0.14rem 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--term-text);
  font: inherit;
  caret-color: var(--term-green);
}

.nf__input-field::placeholder {
  color: var(--term-dim);
}

/* 复制反馈：始终留在 DOM 的 aria-live 状态行，空态占位避免布局跳动 */
.nf__feedback {
  min-height: 1.55em;
  margin: 0;
  padding: 0 var(--space-5);
  background: var(--term-panel);
  color: var(--term-green);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  line-height: 1.55;
  overflow-wrap: anywhere;
  opacity: 0;
  transition: opacity var(--duration-fast) var(--ease-out);
}

.nf__feedback.is-visible {
  opacity: 1;
}

.nf__feedback.is-error {
  color: var(--term-amber);
}

.nf__quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: 0 var(--space-5) var(--space-4);
  background: var(--term-panel);
}

.nf__quick-label {
  margin-right: 0.15rem;
  color: var(--term-dim);
  font-size: 0.68rem;
  letter-spacing: 0.12em;
}

.nf__quick-btn {
  min-height: 34px;
  padding: 0.25rem 0.7rem;
  border: 1px dashed rgba(243, 239, 232, 0.22);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--term-green);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  line-height: 1.4;
  cursor: pointer;
  transition:
    border-color var(--duration-fast) var(--ease-out),
    background var(--duration-fast) var(--ease-out);
}

.nf__quick-btn:hover {
  border-style: solid;
  border-color: var(--term-green);
  background: rgba(127, 196, 167, 0.12);
}

.nf__quick-btn:focus-visible {
  outline: 2px solid var(--term-green);
  outline-offset: 2px;
}

/* ------------------------------------------------------------------ *
 * 推荐页面
 * ------------------------------------------------------------------ */
.nf__suggest {
  margin-top: clamp(2.5rem, 6vw, 4.5rem);
}

.nf__suggest-head {
  display: grid;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
}

.nf__suggest-eyebrow {
  margin: 0;
  color: var(--color-brass);
  font-size: 0.72rem;
  letter-spacing: 0.16em;
}

.nf__suggest-title {
  margin: 0;
  color: var(--color-text-primary);
  font-size: clamp(1.3rem, 2.4vw, 1.7rem);
  font-weight: var(--font-weight-semibold);
  line-height: 1.35;
}

.nf__count {
  color: var(--color-text-muted);
  font-size: 0.78em;
  font-weight: var(--font-weight-regular);
}

.nf__suggest-note {
  margin: 0;
  color: var(--color-text-secondary);
  font-size: 0.9rem;
  line-height: 1.75;
}

.nf__suggest-note code {
  display: inline-block;
  margin-inline: 0.1em;
  padding: 0.08em 0.42em;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xs);
  background: var(--color-surface);
  color: var(--color-text-primary);
  font-family: var(--font-mono);
  font-size: 0.82em;
  overflow-wrap: anywhere;
}

.nf__suggest-list {
  margin: 0;
  padding: 0;
  border-top: 1px solid var(--color-border);
  list-style: none;
}

.nf__suggest-cell {
  border-bottom: 1px solid var(--color-border);
}

.nf__suggest-item {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-4) var(--space-2);
  color: inherit;
  text-decoration: none;
  transition: background var(--duration-fast) var(--ease-out);
}

.nf__suggest-item:hover {
  background: var(--color-accent-subtle);
}

.nf__suggest-item:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: -2px;
}

.nf__suggest-idx {
  color: var(--color-text-muted);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  letter-spacing: 0.05em;
}

.nf__suggest-body {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
}

.nf__suggest-name {
  color: var(--color-text-primary);
  font-size: 1rem;
  font-weight: var(--font-weight-medium);
  line-height: 1.5;
  overflow-wrap: anywhere;
}

.nf__suggest-meta {
  color: var(--color-text-muted);
  font-size: 0.82rem;
  line-height: 1.65;
  overflow-wrap: anywhere;
}

.nf__suggest-go {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--color-text-muted);
  font-size: 0.8rem;
  white-space: nowrap;
  transition:
    color var(--duration-fast) var(--ease-out),
    transform var(--duration-fast) var(--ease-out);
}

.nf__suggest-item:hover .nf__suggest-go {
  color: var(--color-accent);
  transform: translateX(3px);
}

.nf__footer {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-3) var(--space-6);
  margin-top: clamp(2.5rem, 6vw, 4rem);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 0.82rem;
}

.nf__footer p {
  margin: 0;
  line-height: 1.7;
}

.nf__footer a {
  color: var(--color-link);
  text-decoration-color: var(--color-link-underline);
  text-underline-offset: 0.2em;
}

.nf__footer a:hover {
  color: var(--color-link);
  text-decoration-color: var(--color-link-underline-hover);
}

.nf__sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@keyframes nf-blink {
  0%,
  49% {
    opacity: 1;
  }

  50%,
  100% {
    opacity: 0;
  }
}

@media (max-width: 960px) {
  .nf__top {
    grid-template-columns: minmax(0, 1fr);
  }

  .nf__hero {
    padding-top: 0;
  }

  .nf__screen {
    max-height: 380px;
  }
}

@media (max-width: 560px) {
  .nf__screen {
    min-height: 220px;
    padding: var(--space-3) var(--space-4);
    font-size: 0.78rem;
  }

  .nf__prompt-line {
    flex-wrap: wrap;
    padding: var(--space-2) var(--space-4) var(--space-3);
  }

  .nf__input-field {
    flex-basis: 100%;
  }

  .nf__quick {
    padding: 0 var(--space-4) var(--space-4);
  }

  .nf__feedback {
    padding-inline: var(--space-4);
  }

  .nf__suggest-item {
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-2) var(--space-3);
    padding: var(--space-4) var(--space-1);
  }

  .nf__suggest-go {
    grid-column: 2;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nf__caret {
    animation: none;
  }

  .nf__chip,
  .nf__suggest-item,
  .nf__suggest-go,
  .nf__quick-btn,
  .nf__feedback {
    transition: none;
  }

  .nf__suggest-item:hover .nf__suggest-go {
    transform: none;
  }
}
</style>
