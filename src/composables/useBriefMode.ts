import { readonly, ref, type Ref } from 'vue'
import router from '@/router'
import { useCommandBar } from '@/composables/useCommandBar'

/**
 * Brief Mode — 全站「30 秒速审模式」（模块级单例）
 *
 * - `localStorage('site-brief')` 记忆开关（'1' 开 / '0' 关），刷新保留
 * - 地址栏 `?mode=brief` 双向同步：开启时写入、关闭时移除，分享链接可直达速审态
 * - 全局快捷键 `B`：输入框 / 文本域 / 可编辑区 / 模态框（CommandBar）聚焦或打开时自动忽略
 * - 同步 `document.documentElement.dataset.brief`（'true' / 'false'），供全局样式与页面使用
 * - 派发 `brief-mode-change` 事件（detail 为 boolean），仅在状态真正变化时派发
 * - 监听 popstate 与 router.afterEach，浏览器前进后退时保持 URL、内存与存储一致
 * - 打印兜底：beforeprint / 打印媒体查询生效时临时退出速审态，确保 A4 打印始终输出完整正文；
 *   打印结束（afterprint / 媒体查询恢复）自动回到原状态，不改动 localStorage 与地址栏
 */
export const BRIEF_STORAGE_KEY = 'site-brief'
export const BRIEF_QUERY_KEY = 'mode'
export const BRIEF_QUERY_VALUE = 'brief'
export const BRIEF_EVENT = 'brief-mode-change'

function readUrlMode(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return new URLSearchParams(window.location.search).get(BRIEF_QUERY_KEY)
  } catch {
    return null
  }
}

function readInitialBrief(): boolean {
  const requested = readUrlMode()
  if (requested !== null) return requested.trim().toLowerCase() === BRIEF_QUERY_VALUE
  if (typeof window === 'undefined') return false
  try {
    const stored = window.localStorage.getItem(BRIEF_STORAGE_KEY)
    return stored === '1' || stored === 'true'
  } catch {
    return false
  }
}

const brief = ref<boolean>(readInitialBrief())

function syncDataset(next: boolean): void {
  if (typeof document === 'undefined') return
  try {
    document.documentElement.dataset.brief = next ? 'true' : 'false'
  } catch {
    // 极端环境下忽略
  }
}

// 模块加载即同步初始状态，避免首帧出现「完整态」闪动
syncDataset(brief.value)

/** 把当前状态写回地址栏：开启时保留 `mode=brief` 并保留其他查询参数与 hash */
export function syncBriefUrl(): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    const current = url.searchParams.get(BRIEF_QUERY_KEY)
    if (brief.value) {
      if (current === BRIEF_QUERY_VALUE) return
      url.searchParams.set(BRIEF_QUERY_KEY, BRIEF_QUERY_VALUE)
    } else {
      if (current === null) return
      url.searchParams.delete(BRIEF_QUERY_KEY)
    }
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // history API 不可用时保持内存与 localStorage 状态
  }
}

function applyBrief(
  next: boolean,
  options: { persist?: boolean; syncUrl?: boolean; notify?: boolean } = {},
): void {
  const { persist = true, syncUrl: writeUrl = true, notify = true } = options
  const changed = brief.value !== next
  if (changed) brief.value = next
  syncDataset(next)

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BRIEF_STORAGE_KEY, next ? '1' : '0')
    } catch {
      // 写入失败时内存状态仍生效
    }
  }
  if (writeUrl) syncBriefUrl()

  // 幂等：重复 setBrief 同一状态只做自愈同步，不重复广播事件
  if (notify && changed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(BRIEF_EVENT, { detail: next }))
  }
}

export function setBrief(
  next: boolean,
  options?: { persist?: boolean; syncUrl?: boolean; notify?: boolean },
): void {
  applyBrief(Boolean(next), options)
}

export function toggleBrief(): boolean {
  const next = !brief.value
  applyBrief(next)
  return next
}

/** 只接受显式的 URL mode 值；用于路由同步 / 深链，缺省时保持当前状态 */
export function syncBriefFromQuery(value: unknown): void {
  if (value === undefined || value === null || value === '') return
  const raw = (Array.isArray(value) ? value[0] : value) as unknown
  if (typeof raw !== 'string') return
  const normalized = raw.trim().toLowerCase()
  if (normalized === BRIEF_QUERY_VALUE) {
    if (!brief.value) applyBrief(true, { syncUrl: false, notify: false })
  } else if (normalized === 'full') {
    if (brief.value) applyBrief(false, { syncUrl: false, notify: false })
  }
}

/**
 * 从当前地址栏同步速审状态：
 * - 显式 `?mode=brief` 打开，`?mode=full` 关闭
 * - 没有 mode 参数时按当前内存状态把参数补回（开启态保持可分享链接）
 */
export function syncBriefFromAddress(): void {
  const mode = readUrlMode()
  if (mode !== null) syncBriefFromQuery(mode)
  syncBriefUrl()
}

/** 输入框 / 文本域 / 可编辑区 / 模态框（CommandBar 打开）时不抢 B 键 */
function isEditableTarget(target: EventTarget | null): boolean {
  if (typeof document !== 'undefined' && useCommandBar().isOpen.value) return true
  if (!(target instanceof HTMLElement)) return false
  if (target.isContentEditable) return true
  const tag = target.tagName
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true
  return Boolean(
    target.closest('[contenteditable="true"], [role="dialog"][aria-modal="true"]'),
  )
}

function onGlobalKeydown(event: KeyboardEvent): void {
  if (event.defaultPrevented || event.repeat) return
  if (event.isComposing || event.keyCode === 229) return
  if (event.metaKey || event.ctrlKey || event.altKey) return
  if (event.key.toLowerCase() !== 'b') return
  if (isEditableTarget(event.target)) return
  event.preventDefault()
  toggleBrief()
}

function onPopState(): void {
  syncBriefFromAddress()
}

/* 打印期间临时挂起速审态（不持久化、不改地址栏），打印结束自动恢复 */
let printSuspended: boolean | null = null

function suspendBriefForPrint(): void {
  if (printSuspended !== null || !brief.value) return
  printSuspended = brief.value
  applyBrief(false, { persist: false, syncUrl: false, notify: true })
}

function restoreBriefAfterPrint(): void {
  if (printSuspended === null) return
  const restore = printSuspended
  printSuspended = null
  applyBrief(restore, { persist: false, syncUrl: false, notify: true })
}

function onPrintMediaChange(event: MediaQueryListEvent): void {
  if (event.matches) suspendBriefForPrint()
  else restoreBriefAfterPrint()
}

let initialized = false

/** 在 App.vue 挂载时调用一次：安装 B 快捷键、同步初始 DOM 状态与 URL、监听路由与前进后退 */
export function initBriefMode(): void {
  if (typeof window === 'undefined' || initialized) {
    syncDataset(brief.value)
    return
  }
  initialized = true

  // 初始 URL 无 mode：按 localStorage 状态对齐地址栏；有显式 mode：以其为准并沉淀到 localStorage
  if (readUrlMode() !== null) {
    applyBrief(brief.value, { persist: true, syncUrl: false, notify: false })
  } else {
    applyBrief(brief.value, { persist: false, syncUrl: true, notify: false })
  }
  syncDataset(brief.value)

  window.addEventListener('keydown', onGlobalKeydown)
  window.addEventListener('popstate', onPopState)
  window.addEventListener('beforeprint', suspendBriefForPrint)
  window.addEventListener('afterprint', restoreBriefAfterPrint)

  // 打印媒体查询兜底：无头打印 / 打印预览直接切 print 媒体时同样退出速审（如页面以 print 媒体加载则立即生效）
  if (typeof window.matchMedia === 'function') {
    try {
      const printQuery = window.matchMedia('print')
      if (printQuery.matches) suspendBriefForPrint()
      printQuery.addEventListener('change', onPrintMediaChange)
    } catch {
      // 旧环境无 MediaQueryList 事件时仅依赖 beforeprint / afterprint
    }
  }

  // 路由切换后维持 URL 与速审状态一致；若目标准确带 mode=brief 则先同步状态
  router.afterEach((to) => {
    const mode = to.query[BRIEF_QUERY_KEY]
    if (typeof mode === 'string') syncBriefFromQuery(mode)
    syncBriefUrl()
  })
}

export interface BriefModeState {
  brief: Readonly<Ref<boolean>>
  setBrief: typeof setBrief
  toggleBrief: typeof toggleBrief
}

export function useBriefMode(): BriefModeState {
  return {
    brief: readonly(brief),
    setBrief,
    toggleBrief,
  }
}
