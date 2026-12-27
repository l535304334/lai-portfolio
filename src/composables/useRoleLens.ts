import { computed, readonly, ref, type Ref } from 'vue'

/**
 * Role Lens — 全站面试官视角（模块级单例）
 *
 * - `localStorage('site-lens')` 记忆当前视角
 * - 地址栏 `?lens=backend|ai` 双向同步；刷新 / 分享链接可恢复
 * - 同步 `document.documentElement.dataset.lens`，供全局样式与打印使用
 * - 页面导航不会因为 query 缺失而把视角重置：只有显式传入合法 lens 才覆盖
 */
export type RoleLens = 'all' | 'backend' | 'ai'

export interface RoleLensOption {
  value: RoleLens
  /** 顶栏 / 简历切换器上的短标签 */
  label: string
  /** 无障碍与提示文案 */
  fullLabel: string
  description: string
}

export const ROLE_LENS_OPTIONS: readonly RoleLensOption[] = [
  {
    value: 'all',
    label: '全览',
    fullLabel: '全览视图',
    description: '显示全部项目、技术证据与经历',
  },
  {
    value: 'backend',
    label: 'Java 后端',
    fullLabel: 'Java 后端聚焦',
    description: '高亮并发锁序、事务一致性与服务端证据',
  },
  {
    value: 'ai',
    label: '全栈 · AI',
    fullLabel: '全栈 · AI 聚焦',
    description: '高亮 Agent 护栏、跨端交付与离线安全证据',
  },
] as const

export const ROLE_LENS_STORAGE_KEY = 'site-lens'

export function normalizeRoleLens(value: unknown): RoleLens {
  if (value === 'backend' || value === 'java' || value === 'java-backend') return 'backend'
  if (value === 'ai' || value === 'fullstack' || value === 'fullstack-ai') return 'ai'
  return 'all'
}

function readInitialLens(): RoleLens {
  if (typeof window === 'undefined') return 'all'
  try {
    const requested = new URLSearchParams(window.location.search).get('lens')
    if (requested !== null) return normalizeRoleLens(requested)
    const stored = window.localStorage.getItem(ROLE_LENS_STORAGE_KEY)
    if (stored !== null) return normalizeRoleLens(stored)
  } catch {
    // 地址栏 / localStorage 不可用时回退到全览
  }
  return 'all'
}

const lens = ref<RoleLens>(readInitialLens())

function syncDataset(next: RoleLens): void {
  if (typeof document === 'undefined') return
  try {
    document.documentElement.dataset.lens = next
  } catch {
    // 极端环境下忽略
  }
}

syncDataset(lens.value)

function syncUrl(next: RoleLens): void {
  if (typeof window === 'undefined') return
  try {
    const url = new URL(window.location.href)
    if (next === 'all') url.searchParams.delete('lens')
    else url.searchParams.set('lens', next)
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
  } catch {
    // history API 不可用（如部分沙箱）时仍保留内存与 localStorage 状态
  }
}

function applyLens(
  next: RoleLens,
  options: { persist?: boolean; syncUrl?: boolean; notify?: boolean } = {},
): void {
  const { persist = true, syncUrl: writeUrl = true, notify = true } = options
  if (lens.value !== next) lens.value = next
  syncDataset(next)

  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ROLE_LENS_STORAGE_KEY, next)
    } catch {
      // 写入失败时内存状态仍生效
    }
  }
  if (writeUrl) syncUrl(next)

  if (notify && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('role-lens-change', { detail: next }))
  }
}

export function setLens(
  next: RoleLens | string,
  options?: { persist?: boolean; syncUrl?: boolean; notify?: boolean },
): void {
  applyLens(normalizeRoleLens(next), options)
}

/** 循环切换：全览 → Java 后端 → 全栈 · AI → 全览 */
export function cycleLens(): RoleLens {
  const order: RoleLens[] = ['all', 'backend', 'ai']
  const current = order.indexOf(lens.value)
  const next = order[(current + 1) % order.length]!
  applyLens(next)
  return next
}

/**
 * 只接受显式合法的 URL lens；用于 App 路由同步与 popstate。
 * 传入 undefined / 空值时保持当前视角，避免普通页面导航误重置。
 */
export function syncLensFromQuery(value: unknown): void {
  if (value === undefined || value === null || value === '') return
  const normalized = normalizeRoleLens(value)
  if (normalized !== lens.value) applyLens(normalized, { syncUrl: false, notify: false })
}

/** 根据项目 / 能力分类判断是否属于当前视角的证据范围 */
export function roleIncludes(category: string, current: RoleLens = lens.value): boolean {
  if (current === 'all') return true
  const normalized = category.toLowerCase()
  if (current === 'backend') {
    return normalized === 'backend' || normalized === 'java' || normalized === 'server'
  }
  return (
    normalized === 'ai' ||
    normalized === 'fullstack' ||
    normalized === 'frontend' ||
    normalized === 'offline' ||
    normalized === 'cross-platform'
  )
}

export interface RoleLensState {
  lens: Readonly<Ref<RoleLens>>
  option: Readonly<Ref<RoleLensOption>>
  setLens: typeof setLens
  cycleLens: typeof cycleLens
  roleIncludes: (category: string) => boolean
}

export function useRoleLens(): RoleLensState {
  return {
    lens: readonly(lens),
    option: computed(() => ROLE_LENS_OPTIONS.find((item) => item.value === lens.value) ?? ROLE_LENS_OPTIONS[0]!),
    setLens,
    cycleLens,
    roleIncludes: (category: string) => roleIncludes(category, lens.value),
  }
}
